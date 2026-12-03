#!/usr/bin/env node
/**
 * Adds the TurkeyClockWidget WidgetKit extension target to the
 * Capacitor-generated Xcode project (ios/App/App.xcodeproj).
 *
 * WHY THIS SCRIPT EXISTS
 * ----------------------
 * The Codemagic workflow runs `npx cap add ios`, which regenerates the
 * ios/ folder fresh on every build. A widget extension target added by
 * hand in Xcode would be wiped on the next build, so the extension is
 * created here, at build time, after `cap add ios` and before xcodebuild.
 *
 * Run from turkey-clock/ (the Codemagic step does `node scripts/add-widget-extension.js`).
 * Idempotent: if the target already exists it exits 0 without changes.
 *
 * Requires the `xcode` npm package (devDependency, installed by `npm ci`).
 */
'use strict';

const fs = require('fs');
const path = require('path');
const xcode = require('xcode');

const PROJECT_ROOT = path.resolve(__dirname, '..'); // turkey-clock/
const XCODEPROJ_PATH = path.join(PROJECT_ROOT, 'ios', 'App', 'App.xcodeproj', 'project.pbxproj');
const WIDGET_NAME = 'TurkeyClockWidget';
const WIDGET_BUNDLE_ID = 'com.harsh.turkeyclock2.TurkeyClockWidget';
const WIDGET_DIR = path.join(PROJECT_ROOT, 'ios', 'App', WIDGET_NAME);
const WIDGET_SRC_DIR = path.join(__dirname, '..', 'widget');
const WIDGET_FILES = ['TurkeyClockWidget.swift', 'Info.plist'];

function log(msg) {
  console.log(`[widget] ${msg}`);
}

function fail(msg) {
  console.error(`[widget] ERROR: ${msg}`);
  process.exit(1);
}

function unquote(value) {
  return String(value == null ? '' : value).replace(/(^")|("$)/g, '');
}

function objectsOf(project) {
  return project.hash.project.objects;
}

/** Find a native target uuid by (unquoted) name, or null. */
function findTargetUuid(project, name) {
  const targets = objectsOf(project).PBXNativeTarget || {};
  for (const key of Object.keys(targets)) {
    if (key.endsWith('_comment')) continue;
    if (unquote(targets[key].name) === name) return key;
  }
  return null;
}

/** Find a PBXGroup uuid by (unquoted) name, or null. */
function findGroupUuid(project, name) {
  const groups = objectsOf(project).PBXGroup || {};
  for (const key of Object.keys(groups)) {
    if (key.endsWith('_comment')) continue;
    if (unquote(groups[key].name) === name) return key;
  }
  return null;
}

/** Attach a group as a child of the project main group (no-op if already attached). */
function attachGroupToMainGroup(project, groupUuid, groupName) {
  const objects = objectsOf(project);
  const pbxProject = objects.PBXProject[project.hash.project.rootObject];
  const mainGroup = objects.PBXGroup[pbxProject.mainGroup];
  if (!mainGroup) fail('main group not found in project');
  if (!mainGroup.children.some((child) => child.value === groupUuid)) {
    mainGroup.children.push({ value: groupUuid, comment: groupName });
  }
}

/**
 * node-xcode's object factories include keys whose value is `undefined`
 * (e.g. fileEncoding on the .appex reference, path on the Frameworks
 * group). The writer prints those literally as `= undefined;`, which is
 * not valid in the file. Strip them before writing; the keys are absent
 * in Xcode's own output for those objects.
 */
function stripUndefinedValues(value) {
  if (Array.isArray(value)) {
    for (const item of value) {
      if (item && typeof item === 'object') stripUndefinedValues(item);
    }
    return;
  }
  if (value && typeof value === 'object') {
    for (const key of Object.keys(value)) {
      if (value[key] === undefined) {
        delete value[key];
      } else if (typeof value[key] === 'object') {
        stripUndefinedValues(value[key]);
      }
    }
  }
}
function appDeploymentTarget(project) {
  const appUuid = findTargetUuid(project, 'App');
  if (!appUuid) return '15.0';
  const appTarget = objectsOf(project).PBXNativeTarget[appUuid];
  const list = objectsOf(project).XCConfigurationList[appTarget.buildConfigurationList];
  if (!list) return '15.0';
  for (const entry of list.buildConfigurations) {
    const cfg = objectsOf(project).XCBuildConfiguration[entry.value];
    if (cfg && cfg.name === 'Debug' && cfg.buildSettings.IPHONEOS_DEPLOYMENT_TARGET) {
      return unquote(cfg.buildSettings.IPHONEOS_DEPLOYMENT_TARGET);
    }
  }
  return '15.0';
}

/**
 * Override the build settings node-xcode's addTarget() creates for the new
 * target. The writer outputs values verbatim, so quote only where Xcode
 * style needs it (e.g. TARGETED_DEVICE_FAMILY "1,2").
 */
function setWidgetBuildSettings(project, widgetTarget) {
  const deploymentTarget = appDeploymentTarget(project);
  const list = objectsOf(project).XCConfigurationList[
    widgetTarget.pbxNativeTarget.buildConfigurationList
  ];
  if (!list) fail('widget target has no build configuration list');
  for (const entry of list.buildConfigurations) {
    const cfg = objectsOf(project).XCBuildConfiguration[entry.value];
    if (!cfg) continue;
    const s = cfg.buildSettings;
    s.INFOPLIST_FILE = 'TurkeyClockWidget/Info.plist';
    s.IPHONEOS_DEPLOYMENT_TARGET = deploymentTarget;
    s.SWIFT_VERSION = '5.0';
    s.TARGETED_DEVICE_FAMILY = '"1,2"';
    s.APPLICATION_EXTENSION_API_ONLY = 'YES';
    s.ALWAYS_EMBED_SWIFT_STANDARD_LIBRARIES = 'NO';
    s.CURRENT_PROJECT_VERSION = '1';
    s.MARKETING_VERSION = '1.0';
    s.CODE_SIGN_STYLE = 'Automatic';
    if (cfg.name === 'Debug') s.SWIFT_ACTIVE_COMPILATION_CONDITIONS = 'DEBUG';
  }
  log(`widget deployment target ${deploymentTarget} (matches App target)`);
}

/** Rename the "Copy Files" phase addTarget() created to "Embed App Extensions". */
function renameEmbedPhase(project) {
  const phases = objectsOf(project).PBXCopyFilesBuildPhase || {};
  for (const key of Object.keys(phases)) {
    if (key.endsWith('_comment')) continue;
    const phase = phases[key];
    if (phase && unquote(phase.name) === 'Copy Files') {
      phase.name = '"Embed App Extensions"';
      phases[key + '_comment'] = 'Embed App Extensions';
      const appUuid = findTargetUuid(project, 'App');
      const appTarget = objectsOf(project).PBXNativeTarget[appUuid];
      for (const entry of appTarget.buildPhases) {
        if (entry.value === key && entry.comment === 'Copy Files') {
          entry.comment = 'Embed App Extensions';
        }
      }
      log('renamed embed phase to "Embed App Extensions"');
      return;
    }
  }
  fail('embed phase ("Copy Files") not found after addTarget');
}

function main() {
  if (!fs.existsSync(XCODEPROJ_PATH)) {
    fail(`Xcode project not found: ${XCODEPROJ_PATH} (run 'npx cap add ios' first)`);
  }
  for (const file of WIDGET_FILES) {
    if (!fs.existsSync(path.join(WIDGET_SRC_DIR, file))) {
      fail(`widget source missing: widget/${file}`);
    }
  }

  // 1. Copy the widget sources into the (freshly generated) Xcode project.
  fs.mkdirSync(WIDGET_DIR, { recursive: true });
  for (const file of WIDGET_FILES) {
    fs.copyFileSync(path.join(WIDGET_SRC_DIR, file), path.join(WIDGET_DIR, file));
  }
  log(`copied widget sources to ios/App/${WIDGET_NAME}/`);

  // 2. Parse the project.
  const project = xcode.project(XCODEPROJ_PATH);
  project.parseSync();

  if (findTargetUuid(project, WIDGET_NAME)) {
    log(`target ${WIDGET_NAME} already exists, nothing to do`);
    return;
  }

  // 3. node-xcode's addTargetDependency() silently skips the dependency
  // when these sections do not exist yet. A fresh Capacitor project has
  // neither (the App target has no dependencies), so create them first.
  const objects = objectsOf(project);
  objects.PBXTargetDependency = objects.PBXTargetDependency || {};
  objects.PBXContainerItemProxy = objects.PBXContainerItemProxy || {};

  // 4. Create the extension target. This also creates the "Embed App
  // Extensions" copy-files phase on the App target, puts the .appex
  // product in it, and adds an App -> widget target dependency.
  const target = project.addTarget(WIDGET_NAME, 'app_extension', WIDGET_NAME, WIDGET_BUNDLE_ID);
  const widgetUuid = target.uuid;
  log(`created target ${WIDGET_NAME} (${widgetUuid})`);

  // 5. Group for the widget files, attached to the main group.
  const group = project.addPbxGroup([], WIDGET_NAME, WIDGET_NAME, '"<group>"');
  attachGroupToMainGroup(project, group.uuid, WIDGET_NAME);

  // 6. Sources + Frameworks + Resources phases for the widget target,
  // matching what Xcode creates for a Widget Extension target.
  project.addBuildPhase([], 'PBXSourcesBuildPhase', 'Sources', widgetUuid);
  project.addBuildPhase([], 'PBXFrameworksBuildPhase', 'Frameworks', widgetUuid);
  project.addBuildPhase([], 'PBXResourcesBuildPhase', 'Resources', widgetUuid);

  // 7. Swift source into the group and the Sources phase.
  // (The Info.plist needs no file reference: INFOPLIST_FILE points at it.)
  project.addSourceFile('TurkeyClockWidget.swift', { target: widgetUuid }, group.uuid);

  // 8. Link WidgetKit.
  project.addFramework('WidgetKit.framework', { target: widgetUuid });
  const frameworksGroupUuid = findGroupUuid(project, 'Frameworks');
  if (frameworksGroupUuid) attachGroupToMainGroup(project, frameworksGroupUuid, 'Frameworks');

  // 9. Build settings + phase name.
  setWidgetBuildSettings(project, target);
  renameEmbedPhase(project);

  // 10. Write and re-parse to verify.
  stripUndefinedValues(project.hash);
  fs.writeFileSync(XCODEPROJ_PATH, project.writeSync());

  const verify = xcode.project(XCODEPROJ_PATH);
  verify.parseSync();
  const widgetUuidAfterWrite = findTargetUuid(verify, WIDGET_NAME);
  if (!widgetUuidAfterWrite) fail('verification failed: widget target missing after write');
  const widgetTarget = objectsOf(verify).PBXNativeTarget[widgetUuidAfterWrite];
  const phaseComments = widgetTarget.buildPhases.map((p) => p.comment);
  if (
    !phaseComments.includes('Sources') ||
    !phaseComments.includes('Frameworks') ||
    !phaseComments.includes('Resources')
  ) {
    fail(`verification failed: widget target phases are [${phaseComments.join(', ')}]`);
  }
  const widgetConfigs = objectsOf(verify)
    .XCConfigurationList[widgetTarget.buildConfigurationList].buildConfigurations;
  for (const entry of widgetConfigs) {
    const cfg = objectsOf(verify).XCBuildConfiguration[entry.value];
    if (cfg.buildSettings.INFOPLIST_FILE !== 'TurkeyClockWidget/Info.plist') {
      fail(`verification failed: INFOPLIST_FILE is ${cfg.buildSettings.INFOPLIST_FILE}`);
    }
  }
  const appUuid = findTargetUuid(verify, 'App');
  const appTarget = objectsOf(verify).PBXNativeTarget[appUuid];
  if (!appTarget.dependencies || appTarget.dependencies.length === 0) {
    fail('verification failed: App target has no dependency on the widget target');
  }
  log('verified: widget target, phases, settings and App dependency are in place');
  log('done');
}

main();
