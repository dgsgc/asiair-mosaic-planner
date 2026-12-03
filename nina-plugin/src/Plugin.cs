using NINA.Plugin;
using NINA.Plugin.Interfaces;
using NINA.Profile;
using NINA.Profile.Interfaces;
using System;
using System.ComponentModel;
using System.ComponentModel.Composition;
using System.Runtime.CompilerServices;
using System.Threading.Tasks;

namespace MosaicPlannerBridge {

    /// <summary>
    /// The plugin: runs the bridge's small web server while it's switched on. Its settings
    /// (on/off and the port) are on the plugin's page in N.I.N.A. and kept per profile.
    /// </summary>
    [Export(typeof(IPluginManifest))]
    public class BridgePlugin : PluginBase, INotifyPropertyChanged {
        readonly IProfileService profileService;
        readonly IPluginOptionsAccessor settings;
        readonly BridgeServer server;

        [ImportingConstructor]
        public BridgePlugin(IProfileService profileService) {
            this.profileService = profileService;
            settings = new PluginOptionsAccessor(profileService, Guid.Parse(Identifier));
            server = new BridgeServer(profileService);
            profileService.ProfileChanged += OnProfileChanged;
            Apply();
        }

        public override Task Teardown() {
            profileService.ProfileChanged -= OnProfileChanged;
            server.Stop();
            return base.Teardown();
        }

        /// <summary>Whether the planner may send to this PC (the server listens only while this is on).</summary>
        public bool Enabled {
            get => settings.GetValueBoolean(nameof(Enabled), true);
            set {
                if (value == Enabled) return;
                settings.SetValueBoolean(nameof(Enabled), value);
                Apply();
                Changed();
            }
        }

        /// <summary>The port it listens on. The planner uses 1891 unless the rig's N.I.N.A. PC setting says "address:port".</summary>
        public int Port {
            get => settings.GetValueInt32(nameof(Port), BridgeServer.DefaultPort);
            set {
                if (value < 1024 || value > 65535) { Changed(); return; }   // refused: show the old value again
                if (value == Port) return;
                settings.SetValueInt32(nameof(Port), value);
                Apply();
                Changed();
            }
        }

        public string Status => server.Running
            ? $"On: listening on port {server.Port}. Check it with http://localhost:{server.Port}/ in a browser on this PC."
            : Enabled
                ? $"Couldn't listen on port {Port}. Is another program using it? Try another port."
                : "Off: the planner can't send to this PC.";

        void Apply() {
            if (Enabled) {
                if (!server.Running || server.Port != Port) server.Start(Port);
            } else {
                server.Stop();
            }
            Changed(nameof(Status));
        }

        void OnProfileChanged(object? sender, EventArgs e) {
            Apply();
            Changed(nameof(Enabled));
            Changed(nameof(Port));
        }

        public event PropertyChangedEventHandler? PropertyChanged;
        void Changed([CallerMemberName] string? name = null) => PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(name));
    }
}
