// Checks for FilterMatch. Run from helper/:
//   swiftc Sources/Core/FilterMatch.swift Tests/FilterMatchChecks/main.swift -o /tmp/fmcheck && /tmp/fmcheck

import Foundation

var fails = 0
func t(_ want: String, _ opts: [String], _ expect: String?) {
    let got = FilterMatch.pick(want, from: opts)
    if got != expect { fails += 1; print("FAIL \(want) in \(opts): got \(got ?? "nil"), expected \(expect ?? "nil")") }
}
let wheel = ["L", "R", "G", "B", "S", "H", "O", "SA200"]   // a short-named wheel (with a spectrograph grating in slot 8)
t("L", wheel, "L"); t("R", wheel, "R"); t("G", wheel, "G"); t("B", wheel, "B")
t("Ha", wheel, "H"); t("OIII", wheel, "O"); t("SII", wheel, "S")
let long = ["Lum", "Red", "Green", "Blue", "H-alpha", "OIII", "SII"]
t("L", long, "Lum"); t("R", long, "Red"); t("Ha", long, "H-alpha"); t("OIII", long, "OIII"); t("SII", long, "SII")
let numbered = ["1: L", "2: R", "3: G", "4: B", "5: Ha", "6: OIII", "7: SII"]
t("Ha", numbered, "5: Ha"); t("L", numbered, "1: L"); t("SII", numbered, "7: SII")
t("Ha", ["L (1)", "Ha (2)"], "Ha (2)")
let four = ["Lum", "Red", "Grn", "Blu", "SII", "Ha", "OIII", "SA2"]   // the ASIAIR's four-character slot names
t("L", four, "Lum"); t("R", four, "Red"); t("G", four, "Grn"); t("B", four, "Blu")
t("SII", four, "SII"); t("Ha", four, "Ha"); t("OIII", four, "OIII")
t("ha", ["HA", "OIII"], "HA")                 // case
t("Ha", ["L", "R", "G", "B"], nil)            // missing
t("Ha", ["H", "Ha"], "Ha")                    // exact name wins over alias
t("OIII", ["O", "O3"], nil)                   // two aliases: ambiguous, set by hand
t("R", ["Red", "Red"], nil)                   // duplicate names: ambiguous
t("", wheel, nil)
t("Ha", ["Hb", "OIII"], nil)
t("B", ["Bayer", "B"], "B")
t("L", ["L-Pro", "L"], "L")                   // L-Pro filter isn't luminance
print(fails == 0 ? "all filter-match checks pass" : "\(fails) failed")
if fails > 0 { exit(1) }
