using NINA.Plugin;
using NINA.Plugin.Interfaces;
using NINA.Profile.Interfaces;
using System.ComponentModel.Composition;
using System.Threading.Tasks;

namespace MosaicPlannerBridge {

    /// <summary>The plugin: starts the bridge's small web server when N.I.N.A. loads it.</summary>
    [Export(typeof(IPluginManifest))]
    public class BridgePlugin : PluginBase {
        readonly BridgeServer server;

        [ImportingConstructor]
        public BridgePlugin(IProfileService profileService) {
            server = new BridgeServer(profileService, BridgeServer.DefaultPort);
            server.Start();
        }

        public override Task Teardown() {
            server.Stop();
            return base.Teardown();
        }
    }
}
