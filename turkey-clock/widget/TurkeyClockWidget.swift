import SwiftUI
import WidgetKit

// MARK: - Timeline
//
// The widget shows Turkey (Europe/Istanbul) time. It needs no shared data
// and no app group: every entry is just a date, and the view formats that
// date in the Istanbul time zone.
//
// NOTE: iOS widgets cannot tick every second. The timeline below has one
// entry per minute, so the time updates once a minute. Do not add a
// per-second timer — WidgetKit will not run it.

/// One timeline entry per minute. The view renders the entry's date as
/// Turkey time.
struct TurkeyTimeEntry: TimelineEntry {
    let date: Date
}

struct TurkeyTimeProvider: TimelineProvider {
    func placeholder(in context: Context) -> TurkeyTimeEntry {
        TurkeyTimeEntry(date: Date())
    }

    func getSnapshot(in context: Context, completion: @escaping (TurkeyTimeEntry) -> Void) {
        completion(TurkeyTimeEntry(date: Date()))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<TurkeyTimeEntry>) -> Void) {
        let calendar = Calendar.current
        let now = Date()
        // Align to the current minute so entries land on minute boundaries.
        let start = calendar.date(bySetting: .second, value: 0, of: now) ?? now
        var entries: [TurkeyTimeEntry] = []
        entries.reserveCapacity(361)
        // One entry per minute for the next 6 hours. iOS shows the entry
        // whose date is the latest at or before "now", so the displayed
        // time steps forward once a minute.
        for offset in 0...360 {
            if let date = calendar.date(byAdding: .minute, value: offset, to: start) {
                entries.append(TurkeyTimeEntry(date: date))
            }
        }
        completion(Timeline(entries: entries, policy: .atEnd))
    }
}

// MARK: - Formatting

private enum TurkeyTime {
    static let timeZone = TimeZone(identifier: "Europe/Istanbul") ?? TimeZone.current

    private static func formatter(format: String) -> DateFormatter {
        let formatter = DateFormatter()
        formatter.locale = Locale(identifier: "en_US_POSIX")
        formatter.timeZone = timeZone
        formatter.dateFormat = format
        return formatter
    }

    private static let hourFormatter = formatter(format: "h")
    private static let minuteFormatter = formatter(format: "mm")
    private static let ampmFormatter = formatter(format: "a")
    private static let dateFormatter = formatter(format: "EEEE d")

    /// 12-hour time parts, e.g. ("3", "45", "PM").
    static func parts(for date: Date) -> (hour: String, minute: String, ampm: String) {
        (
            hourFormatter.string(from: date),
            minuteFormatter.string(from: date),
            ampmFormatter.string(from: date)
        )
    }

    /// Weekday + day, e.g. "THURSDAY 3".
    static func dateLine(for date: Date) -> String {
        dateFormatter.string(from: date).uppercased()
    }
}

// MARK: - Views

/// Red accent from the Turkey Clock page (#e30a17).
private let turkeyRed = Color(red: 227.0 / 255.0, green: 10.0 / 255.0, blue: 23.0 / 255.0)

private struct AmPmBadge: View {
    let ampm: String

    var body: some View {
        Text(ampm)
            .font(.system(size: 13, weight: .bold))
            .foregroundColor(.white)
            .padding(.horizontal, 6)
            .padding(.vertical, 3)
            .background(turkeyRed)
            .cornerRadius(6)
    }
}

private struct TurkeyLabel: View {
    var body: some View {
        Text("TURKEY")
            .font(.system(size: 11, weight: .bold, design: .monospaced))
            .tracking(2)
            .foregroundColor(.secondary)
    }
}

/// Small widget: "TURKEY" label, big HH:MM, AM/PM badge.
private struct TurkeyClockSmallView: View {
    let entry: TurkeyTimeEntry

    var body: some View {
        let time = TurkeyTime.parts(for: entry.date)
        ZStack {
            Color(.systemBackground)
            VStack(alignment: .leading, spacing: 0) {
                HStack {
                    TurkeyLabel()
                    Spacer()
                    AmPmBadge(ampm: time.ampm)
                }
                Spacer()
                Text("\(time.hour):\(time.minute)")
                    .font(.system(size: 40, weight: .bold, design: .monospaced))
                    .minimumScaleFactor(0.8)
            }
            .padding(14)
        }
    }
}

/// Medium widget: "TURKEY" label, big HH:MM + AM/PM badge, weekday + day.
private struct TurkeyClockMediumView: View {
    let entry: TurkeyTimeEntry

    var body: some View {
        let time = TurkeyTime.parts(for: entry.date)
        ZStack {
            Color(.systemBackground)
            VStack(alignment: .leading, spacing: 2) {
                TurkeyLabel()
                HStack(alignment: .firstTextBaseline, spacing: 6) {
                    Text("\(time.hour):\(time.minute)")
                        .font(.system(size: 54, weight: .bold, design: .monospaced))
                        .minimumScaleFactor(0.8)
                    AmPmBadge(ampm: time.ampm)
                }
                Text(TurkeyTime.dateLine(for: entry.date))
                    .font(.system(size: 15, weight: .semibold, design: .monospaced))
                    .foregroundColor(.secondary)
            }
            .padding(16)
        }
    }
}

struct TurkeyClockWidgetView: View {
    var entry: TurkeyTimeEntry
    @Environment(\.widgetFamily) var family

    var body: some View {
        switch family {
        case .systemMedium:
            TurkeyClockMediumView(entry: entry)
        default:
            TurkeyClockSmallView(entry: entry)
        }
    }
}

// MARK: - Widget

@main
struct TurkeyClockWidgetBundle: WidgetBundle {
    var body: some Widget {
        TurkeyClockWidget()
    }
}

struct TurkeyClockWidget: Widget {
    let kind: String = "TurkeyClockWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: TurkeyTimeProvider()) { entry in
            TurkeyClockWidgetView(entry: entry)
        }
        .configurationDisplayName("Turkey Clock")
        .description("Current time in Turkey.")
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}
