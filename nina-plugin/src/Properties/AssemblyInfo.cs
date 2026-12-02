using System.Reflection;
using System.Runtime.InteropServices;

[assembly: Guid("4f0f3c1e-6a0b-4b1c-9b8e-2d7c5e1a9f31")]
[assembly: AssemblyTitle("Mosaic Planner Bridge")]
[assembly: AssemblyDescription("Lets the Astro Target Planner add targets and mosaics to Target Scheduler over your network.")]
[assembly: AssemblyCompany("dgsgc")]
[assembly: AssemblyProduct("Mosaic Planner Bridge")]
[assembly: AssemblyCopyright("Copyright (c) 2026 The Astro Target Planner contributors. MIT licence.")]
[assembly: ComVisible(false)]
[assembly: AssemblyVersion("0.2.5.0")]
[assembly: AssemblyFileVersion("0.2.5.0")]

[assembly: AssemblyMetadata("MinimumApplicationVersion", "3.2.0.9001")]
[assembly: AssemblyMetadata("License", "MIT")]
[assembly: AssemblyMetadata("LicenseURL", "https://github.com/dgsgc/astro-target-planner/blob/main/LICENSE")]
[assembly: AssemblyMetadata("Repository", "https://github.com/dgsgc/astro-target-planner")]
[assembly: AssemblyMetadata("Homepage", "https://astroimagingtools.com/astro-target-planner/")]
[assembly: AssemblyMetadata("Tags", "Target Scheduler,Mosaic,Planner")]
[assembly: AssemblyMetadata("LongDescription", "Adds what you plan in the Astro Target Planner (single targets and mosaics, with their exposures by filter) to the Target Scheduler plugin, as extra projects and targets. It only ever adds: nothing already in Target Scheduler is changed, and the database is backed up before every send. It listens on port 1891 and answers only computers on your local network or Tailscale. Needs the Target Scheduler plugin.")]
