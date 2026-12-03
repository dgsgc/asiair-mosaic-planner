using System.ComponentModel.Composition;
using System.Windows;

namespace MosaicPlannerBridge {

    /// <summary>Hands N.I.N.A. the settings template in Options.xaml.</summary>
    [Export(typeof(ResourceDictionary))]
    public partial class Options : ResourceDictionary {
        public Options() {
            InitializeComponent();
        }
    }
}
