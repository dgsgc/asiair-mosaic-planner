// The Send window shared by ASIAIR Plan Sender and the Astro Target Planner
// app: the plans to send, permission and ASIAIR-app checks, Send, and a log.

import AppKit
import ApplicationServices
import SwiftUI
import UniformTypeIdentifiers

@MainActor
final class Model: ObservableObject {
    static let shared = Model()

    @Published var fileURL: URL?
    /// Where the plans came from when there is no file ("From the planner").
    @Published var sourceName: String?
    @Published var plans: [Plan] = []
    @Published var chosen: Set<String> = []
    @Published var log: [String] = []
    @Published var running = false
    @Published var trusted = AXIsProcessTrusted()
    @Published var asiairRunning = false
    @Published var error: String?

    // Direct send (advanced): talk to the ASIAIR over its own port 4700 with
    // the user's own RSA key, instead of driving the ASIAIR app. Opt-in.
    @Published var directMode = UserDefaults.standard.bool(forKey: "directMode") {
        didSet { UserDefaults.standard.set(directMode, forKey: "directMode") }
    }
    @Published var directHost = UserDefaults.standard.string(forKey: "directHost") ?? "" {
        didSet { UserDefaults.standard.set(directHost, forKey: "directHost") }
    }
    @Published var directKeyPath = UserDefaults.standard.string(forKey: "directKeyPath") ?? "" {
        didSet { UserDefaults.standard.set(directKeyPath, forKey: "directKeyPath") }
    }

    /// Called with the plan names after a send finishes without a problem
    /// (the planner app uses it to clear its Waiting to send list).
    var onFinished: (([String]) -> Void)?

    private var sender: Sender?
    private var timer: Timer?

    init() {
        timer = Timer.scheduledTimer(withTimeInterval: 1.5, repeats: true) { _ in
            Task { @MainActor in self.refresh() }
        }
        refresh()
    }

    func refresh() {
        trusted = AXIsProcessTrusted()
        asiairRunning = !NSRunningApplication.runningApplications(withBundleIdentifier: ASIAIRApp.bundleID).isEmpty
    }

    func askForPermission() {
        let opts = [kAXTrustedCheckOptionPrompt.takeUnretainedValue() as String: true] as CFDictionary
        _ = AXIsProcessTrustedWithOptions(opts)
        if let url = URL(string: "x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility") {
            NSWorkspace.shared.open(url)
        }
    }

    func chooseFile() {
        let panel = NSOpenPanel()
        panel.allowedContentTypes = [UTType(filenameExtension: "asiairplan") ?? .json, .json]
        panel.allowsMultipleSelection = false
        if panel.runModal() == .OK, let url = panel.url { load(url) }
    }

    func chooseKey() {
        let panel = NSOpenPanel()
        panel.allowedContentTypes = [UTType(filenameExtension: "pem") ?? .data, .data, .text]
        panel.allowsMultipleSelection = false
        panel.message = "Choose your RSA key file (the one you extracted from your own ASIAIR app)."
        if panel.runModal() == .OK, let url = panel.url { directKeyPath = url.path }
    }

    /// Plans handed over by the planner app.
    func load(_ data: Data, from source: String) {
        guard !running else { return }
        error = nil
        do {
            let f = try PlanFile.load(data, name: source)
            fileURL = nil
            sourceName = source
            plans = f.plans
            chosen = Set(f.plans.map(\.name))
            log = []
        } catch {
            self.error = "\(error)"
        }
    }

    func load(_ url: URL) {
        error = nil
        do {
            let f = try PlanFile.load(url)
            fileURL = url
            sourceName = nil
            plans = f.plans
            chosen = Set(f.plans.map(\.name))
            log = []
        } catch {
            self.error = "\(error)"
        }
    }

    var canSend: Bool {
        guard !running, !chosen.isEmpty else { return false }
        return directMode
            ? (!directHost.trimmingCharacters(in: .whitespaces).isEmpty && !directKeyPath.isEmpty)
            : (trusted && asiairRunning)
    }

    func send() {
        if directMode { sendDirect() } else { sendViaApp() }
    }

    private func sendViaApp() {
        let todo = plans.filter { chosen.contains($0.name) }
        guard !todo.isEmpty else { return }
        running = true
        error = nil
        log = ["Sending \(todo.count) plan\(todo.count == 1 ? "" : "s"). Don't use the mouse or keyboard until it has finished."]
        Thread.detachNewThread { [weak self] in
            var problem: String?
            do {
                let s = try Sender(log: { line in Task { @MainActor in self?.log.append(line) } })
                s.debugFolder = FileManager.default.urls(for: .desktopDirectory, in: .userDomainMask).first
                Task { @MainActor in self?.sender = s }
                try s.send(todo)
            } catch {
                problem = "\(error)"
            }
            Task { @MainActor in
                guard let self else { return }
                self.running = false
                self.sender = nil
                if let problem {
                    self.error = problem
                    self.log.append("Stopped: \(problem)")
                } else {
                    self.onFinished?(todo.map(\.name))
                }
                NSApp.activate(ignoringOtherApps: true)
            }
        }
    }

    /// Direct send over 4700. Each plan becomes one ASIAIR plan, created
    /// DISABLED; nothing is started. Needs the user's own RSA key.
    private func sendDirect() {
        let todo = plans.filter { chosen.contains($0.name) }
        guard !todo.isEmpty else { return }
        let host = directHost.trimmingCharacters(in: .whitespaces)
        let keyPath = (directKeyPath as NSString).expandingTildeInPath
        running = true
        error = nil
        log = ["Direct send to \(host) over port 4700 (\(todo.count) plan\(todo.count == 1 ? "" : "s"))…"]
        Thread.detachNewThread { [weak self] in
            var problem: String?
            var done: [String] = []
            do {
                let keyPEM = try String(contentsOfFile: keyPath, encoding: .utf8)
                for plan in todo {
                    let r = try DirectSend.send(plan, host: host, keyPEM: keyPEM, allowAnyName: true)
                    let line = "✓ \(r.name): plan \(r.planId), \(r.targets) target\(r.targets == 1 ? "" : "s"), created disabled"
                    Task { @MainActor in self?.log.append(line) }
                    done.append(plan.name)
                }
            } catch {
                problem = "\(error)"
            }
            Task { @MainActor in
                guard let self else { return }
                self.running = false
                if let problem {
                    self.error = problem
                    self.log.append("Stopped: \(problem)")
                } else {
                    self.log.append("Done. Open the plans in the ASIAIR app, check them, then enable and start.")
                    self.onFinished?(done)
                }
                NSApp.activate(ignoringOtherApps: true)
            }
        }
    }

    func stop() {
        sender?.stopRequested = true
        log.append("Stopping after the current step…")
    }
}

/// This app's name, for messages ("ASIAIR Plan Sender" or "Astro Target Planner").
let appName = Bundle.main.object(forInfoDictionaryKey: "CFBundleName") as? String ?? "This app"

extension Color {
    /// The planner's own colour in the tools' shared design (teal #3bb3a1).
    static let plannerTeal = Color(red: 59 / 255, green: 179 / 255, blue: 161 / 255)
}

struct ContentView: View {
    @EnvironmentObject var model: Model
    @State private var dropping = false
    /// Set when shown as a sheet in the planner app: adds a heading and Done,
    /// and the plans come from the planner rather than a file.
    var onClose: (() -> Void)? = nil

    /// Filters asked for by the ticked plans.
    var chosenFilters: [String] {
        var out: [String] = []
        for p in model.plans where model.chosen.contains(p.name) { for f in p.filters where !out.contains(f) { out.append(f) } }
        return out
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            if let onClose {
                HStack {
                    Text("Send to ASIAIR").font(.title2.bold())
                    Spacer()
                    Button("Done") { onClose() }
                        .keyboardShortcut(.cancelAction)
                        .disabled(model.running)
                }
            }
            Text(onClose != nil
                 ? "Enters these plans into the ASIAIR app for Mac, exposures included. Each target becomes its own ASIAIR plan; nothing is started."
                 : "Enters plans from the Astro Target Planner into the ASIAIR app, exposures included. Each plan becomes its own ASIAIR plan; nothing is started.")
                .font(.callout).foregroundStyle(.secondary)
                .fixedSize(horizontal: false, vertical: true)

            if !model.directMode {
                if !model.trusted {
                    Banner(symbol: "lock.shield", tint: .orange,
                           text: "\(appName) needs permission to operate the ASIAIR app. Allow it under Privacy & Security → Accessibility (if it is already listed and switched on, remove it with − and add it again with +), then come back.") {
                        Button("Open Settings") { model.askForPermission() }
                    }
                }
                if !model.asiairRunning {
                    Banner(symbol: "exclamationmark.triangle", tint: .yellow,
                           text: "Open the ASIAIR app and connect it to the ASIAIR you want the plans on.") { EmptyView() }
                }
            }

            fileArea

            directArea

            if !chosenFilters.isEmpty {
                Banner(symbol: "camera.filters", tint: .blue,
                       text: model.directMode
                       ? "Each line's filter (\(chosenFilters.joined(separator: ", "))) is matched to a slot on your wheel by name (Ha matches H, OIII matches O, and so on). If one doesn't match, the send stops and names it — rename it in the planner or set it on the rig."
                       : "Each line's filter (\(chosenFilters.joined(separator: ", "))) is picked on your filter wheel by name: Ha also matches H, OIII matches O, and so on. If one doesn't match a slot, the Sender says so at the end; set that one in the ASIAIR app.") { EmptyView() }
            }

            if !model.plans.isEmpty {
                List {
                    ForEach(model.plans, id: \.name) { p in
                        Toggle(isOn: Binding(
                            get: { model.chosen.contains(p.name) },
                            set: { on in if on { model.chosen.insert(p.name) } else { model.chosen.remove(p.name) } }
                        )) {
                            VStack(alignment: .leading, spacing: 2) {
                                Text(p.name).font(.headline)
                                Text(p.summary.split(separator: "\n").dropFirst().joined(separator: " · "))
                                    .font(.caption).foregroundStyle(.secondary)
                                Text("\(p.targets.count) target\(p.targets.count == 1 ? "" : "s")")
                                    .font(.caption2).foregroundStyle(.secondary)
                            }
                        }
                        .disabled(model.running)
                    }
                }
                .frame(minHeight: 120)
            }

            HStack {
                Button {
                    model.send()
                } label: {
                    Label(model.directMode ? "Send direct to ASIAIR" : "Send to ASIAIR", systemImage: "paperplane.fill")
                        .frame(minWidth: 140)
                }
                .keyboardShortcut(.defaultAction)
                .disabled(!model.canSend)
                if model.running {
                    if !model.directMode { Button("Stop", role: .cancel) { model.stop() } }
                    ProgressView().controlSize(.small)
                }
                Spacer()
                if !model.directMode {
                    Text("Leave the mouse alone while it works.").font(.caption).foregroundStyle(.secondary)
                }
            }

            if let e = model.error {
                Text(e).foregroundStyle(.red).font(.callout).fixedSize(horizontal: false, vertical: true)
            }

            ScrollViewReader { proxy in
                ScrollView {
                    VStack(alignment: .leading, spacing: 2) {
                        ForEach(Array(model.log.enumerated()), id: \.offset) { i, line in
                            Text(line).font(.system(.caption, design: .monospaced)).id(i)
                                .frame(maxWidth: .infinity, alignment: .leading)
                        }
                    }
                    .padding(8)
                    .frame(maxWidth: .infinity, alignment: .leading)
                }
                .frame(maxWidth: .infinity)
                .background(Color(nsColor: .textBackgroundColor))
                .clipShape(RoundedRectangle(cornerRadius: 6))
                .overlay(RoundedRectangle(cornerRadius: 6).stroke(Color(nsColor: .separatorColor)))
                .onChange(of: model.log.count) { n in proxy.scrollTo(n - 1) }
            }
            .frame(minHeight: 120)
        }
        .padding(18)
    }

    var fileArea: some View {
        HStack(spacing: 12) {
            Image(systemName: "doc.badge.plus").font(.title2).foregroundStyle(.secondary)
            VStack(alignment: .leading, spacing: 2) {
                Text(model.sourceName ?? model.fileURL?.lastPathComponent ?? "Drop a send file here")
                    .font(.headline)
                Text(model.sourceName != nil || model.fileURL != nil || !model.plans.isEmpty
                     ? "Check the plans below, then press Send to ASIAIR."
                     : "In the planner, press Send to ASIAIR and the plans open here. Or drop a file from its Save as a file.")
                    .font(.caption).foregroundStyle(.secondary)
            }
            Spacer()
            if onClose == nil {
                Button("Open…") { model.chooseFile() }.disabled(model.running)
            }
        }
        .padding(12)
        .background(RoundedRectangle(cornerRadius: 8).strokeBorder(dropping ? Color.accentColor : Color(nsColor: .separatorColor),
                                                                    style: StrokeStyle(lineWidth: 1.5, dash: [5])))
        .onDrop(of: [.fileURL], isTargeted: $dropping) { items in
            guard let item = items.first else { return false }
            _ = item.loadObject(ofClass: URL.self) { url, _ in
                if let url { Task { @MainActor in model.load(url) } }
            }
            return true
        }
    }

    /// Direct send (advanced): send over the ASIAIR's own port 4700 with the
    /// user's own RSA key, instead of driving the ASIAIR app.
    var directArea: some View {
        VStack(alignment: .leading, spacing: 8) {
            Toggle(isOn: Binding(get: { model.directMode }, set: { model.directMode = $0 })) {
                Text("Direct send (advanced)").font(.subheadline.weight(.medium))
            }
            .disabled(model.running)

            if model.directMode {
                Text("Writes the plans straight to the ASIAIR over its own connection — no ASIAIR app needed, filters and per-line gain included. It needs the ASIAIR's RSA key, which you extract once from your own copy of the ASIAIR app. See the how-to; use at your own risk.")
                    .font(.caption).foregroundStyle(.secondary)
                    .fixedSize(horizontal: false, vertical: true)

                HStack(spacing: 8) {
                    Text("ASIAIR address").font(.caption).frame(width: 110, alignment: .trailing)
                    TextField("e.g. 192.168.1.10 or air.local", text: Binding(
                        get: { model.directHost }, set: { model.directHost = $0 }))
                        .textFieldStyle(.roundedBorder)
                        .disabled(model.running)
                }
                HStack(spacing: 8) {
                    Text("RSA key file").font(.caption).frame(width: 110, alignment: .trailing)
                    Text(model.directKeyPath.isEmpty ? "No file chosen" : (model.directKeyPath as NSString).lastPathComponent)
                        .font(.caption).foregroundStyle(model.directKeyPath.isEmpty ? .secondary : .primary)
                        .lineLimit(1).truncationMode(.middle)
                    Spacer()
                    Button("Choose…") { model.chooseKey() }.disabled(model.running)
                }
                Banner(symbol: "exclamationmark.shield", tint: .orange,
                       text: "Direct send uses an interface ZWO doesn't publish, with a key from their app. It can break with a firmware update, and it's unofficial. The plans are created switched off; nothing is ever started, and the mount and camera are never touched.") { EmptyView() }
            }
        }
        .padding(12)
        .background(RoundedRectangle(cornerRadius: 8).fill(Color(nsColor: .controlBackgroundColor)))
        .overlay(RoundedRectangle(cornerRadius: 8).stroke(Color(nsColor: .separatorColor)))
    }
}

struct Banner<Extra: View>: View {
    let symbol: String
    let tint: Color
    let text: String
    @ViewBuilder let extra: () -> Extra

    var body: some View {
        HStack(alignment: .top, spacing: 10) {
            Image(systemName: symbol).foregroundStyle(tint)
            Text(text).font(.callout).fixedSize(horizontal: false, vertical: true)
            Spacer()
            extra()
        }
        .padding(10)
        .background(RoundedRectangle(cornerRadius: 8).fill(tint.opacity(0.12)))
    }
}
