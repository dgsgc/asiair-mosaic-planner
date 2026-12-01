// Matching the planner's filter names to the names on an ASIAIR's filter wheel.
//
// The planner uses L, R, G, B, Ha, SII and OIII. ASIAIR users name their wheel
// slots themselves: often the same, often short (H, S, O), sometimes longer
// ("Red", "Lum", "H-alpha"). The ASIAIR app may also show a slot number with the
// name. Used by Sender.chooseFilter (tested 1 Dec 2026 on an ASIAIR Mini with a
// ZWO EFW whose slots were L, R, G, B, S, H, O and 8).

import Foundation

public enum FilterMatch {
    /// Each planner filter and the wheel names that mean the same (lower case,
    /// without spaces, dashes or dots).
    static let aliases: [String: [String]] = [
        "l": ["l", "lum", "luminance", "lumi", "lu"],
        "r": ["r", "red"],
        "g": ["g", "green", "grn", "gr", "gree"],
        "b": ["b", "blue", "blu", "bl"],
        "ha": ["ha", "h", "halpha", "hα", "hydrogenalpha", "h_alpha", "hal", "halp"],
        "oiii": ["oiii", "o", "o3", "oxygen", "oxygeniii", "oxy"],
        "sii": ["sii", "s", "s2", "sulfur", "sulphur", "sulfurii", "sulphurii", "sul", "sulf"],
    ]

    /// A wheel name without a slot number in front ("1: L", "#2 Red", "3 - Ha")
    /// or behind ("L (1)"), lower case, without spaces, dashes, dots or "filter".
    static func key(_ name: String) -> String {
        var s = name.lowercased()
        s = s.replacingOccurrences(of: #"^\s*(slot\s*)?#?\d+\s*[:.)\-–]?\s*"#, with: "", options: .regularExpression)
        s = s.replacingOccurrences(of: #"\s*\(\s*\d+\s*\)\s*$"#, with: "", options: .regularExpression)
        s = s.replacingOccurrences(of: "filter", with: "")
        s = s.replacingOccurrences(of: #"[\s\-\.]"#, with: "", options: .regularExpression)
        return s
    }

    /// The wheel option to pick for a planner filter, or nil when none matches
    /// or more than one does (then the user has to set it by hand).
    public static func pick(_ wanted: String, from options: [String]) -> String? {
        let w = key(wanted)
        guard !w.isEmpty else { return nil }
        // The same name, apart from case, spaces and slot numbers.
        let same = options.filter { key($0) == w }
        if same.count == 1 { return same[0] }
        if same.count > 1 { return nil }
        // Otherwise a known alias of the planner's filter.
        guard let group = aliases.first(where: { $0.key == w || $0.value.contains(w) })?.value else { return nil }
        let hits = options.filter { group.contains(key($0)) }
        return hits.count == 1 ? hits[0] : nil
    }
}
