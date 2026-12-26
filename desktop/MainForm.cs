using System.Diagnostics;
using System.Text.Json;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace SudoLu.Desktop;

/// <summary>
/// Main native desktop window hosting the bundled SudoLu web application inside WebView2.
/// </summary>
internal sealed class MainForm : Form
{
    private const string VirtualHostName = "sudolu.local";
    private const string AppUrl = $"https://{VirtualHostName}/index.html";
    private const int TargetWindowWidth = 820;
    private const int TargetWindowHeight = 1000;

    private readonly WebView2 _webView;
    private bool _isDarkMode;

    public MainForm()
    {
        _isDarkMode = WindowThemeHelper.LoadInitialDarkMode();
        Color initialBackground = WindowThemeHelper.GetBackgroundColor(_isDarkMode);

        Text = "SudoLu - Sudoku para PC";
        StartPosition = FormStartPosition.CenterScreen;
        MinimumSize = new Size(460, 680);
        BackColor = initialBackground;

        ApplyResponsiveInitialSize();
        ApplyExecutableIcon();

        _webView = new WebView2
        {
            Dock = DockStyle.Fill,
            DefaultBackgroundColor = initialBackground,
        };
        Controls.Add(_webView);

        Load += HandleFormLoad;
    }

    protected override void OnHandleCreated(EventArgs e)
    {
        base.OnHandleCreated(e);
        WindowThemeHelper.ApplyTitleBarTheme(Handle, _isDarkMode);
    }

    private void ApplyResponsiveInitialSize()
    {
        Rectangle workingArea = Screen.FromControl(this).WorkingArea;
        int maxWidth = Math.Max(MinimumSize.Width, workingArea.Width - 32);
        int maxHeight = Math.Max(MinimumSize.Height, workingArea.Height - 32);

        Size = new Size(
            Math.Min(TargetWindowWidth, maxWidth),
            Math.Min(TargetWindowHeight, maxHeight));
    }

    private void ApplyExecutableIcon()
    {
        try
        {
            Icon? executableIcon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
            if (executableIcon is not null)
            {
                Icon = executableIcon;
            }
        }
        catch
        {
            // Keep default window icon if extraction fails.
        }
    }

    private async void HandleFormLoad(object? sender, EventArgs e)
    {
        await InitializeWebViewAsync();
    }

    private async Task InitializeWebViewAsync()
    {
        string? webRoot = ResolveWebRootDirectory();
        if (webRoot is null)
        {
            MessageBox.Show(
                this,
                "Os arquivos do SudoLu não foram encontrados (index.html ausente).\nExecute 'npm run build:desktop' na pasta do projeto e tente novamente.",
                "SudoLu - Arquivos ausentes",
                MessageBoxButtons.OK,
                MessageBoxIcon.Error);
            Close();
            return;
        }

        try
        {
            string userDataFolder = Path.Combine(WindowThemeHelper.GetAppDataDirectory(), "WebView2");
            CoreWebView2Environment environment = await CoreWebView2Environment.CreateAsync(
                userDataFolder: userDataFolder);

            await _webView.EnsureCoreWebView2Async(environment);

            CoreWebView2 core = _webView.CoreWebView2;
            ConfigureWebViewSettings(core.Settings);
            core.SetVirtualHostNameToFolderMapping(
                VirtualHostName,
                webRoot,
                CoreWebView2HostResourceAccessKind.Allow);

            core.NavigationStarting += HandleNavigationStarting;
            core.NewWindowRequested += HandleNewWindowRequested;
            core.WebMessageReceived += HandleWebMessageReceived;

            try
            {
                await core.Profile.ClearBrowsingDataAsync(CoreWebView2BrowsingDataKinds.DiskCache);
            }
            catch
            {
                // Ignore cache-clear errors so startup proceeds cleanly.
            }

            long cacheVersion = File.GetLastWriteTimeUtc(Path.Combine(webRoot, "index.html")).Ticks;
            _webView.Source = new Uri($"{AppUrl}?v={cacheVersion}");
        }
        catch (WebView2RuntimeNotFoundException)
        {
            MessageBox.Show(
                this,
                "O Microsoft Edge WebView2 Runtime não está instalado neste computador.\nInstale o WebView2 Runtime da Microsoft para executar o SudoLu.",
                "SudoLu - WebView2 necessário",
                MessageBoxButtons.OK,
                MessageBoxIcon.Error);
            Close();
        }
        catch (Exception ex)
        {
            MessageBox.Show(
                this,
                $"Não foi possível iniciar o SudoLu ({ex.Message}).",
                "SudoLu - Erro ao iniciar",
                MessageBoxButtons.OK,
                MessageBoxIcon.Error);
            Close();
        }
    }

    private static void ConfigureWebViewSettings(CoreWebView2Settings settings)
    {
        settings.IsStatusBarEnabled = false;
        settings.IsPinchZoomEnabled = false;
        settings.IsZoomControlEnabled = false;
        settings.AreBrowserAcceleratorKeysEnabled = false;
#if !DEBUG
        settings.AreDefaultContextMenusEnabled = false;
        settings.AreDevToolsEnabled = false;
#endif
    }

    private static string? ResolveWebRootDirectory()
    {
        string bundledRoot = Path.Combine(AppContext.BaseDirectory, "wwwroot");
        if (File.Exists(Path.Combine(bundledRoot, "index.html")))
        {
            return bundledRoot;
        }

        // Allow running directly from desktop/bin/<Config>/... during local development.
        DirectoryInfo? current = new(AppContext.BaseDirectory);
        for (int depth = 0; depth < 6 && current is not null; depth++)
        {
            string devDist = Path.Combine(current.FullName, "dist");
            if (File.Exists(Path.Combine(devDist, "index.html")))
            {
                return devDist;
            }
            current = current.Parent;
        }

        return null;
    }

    private static void HandleNavigationStarting(object? sender, CoreWebView2NavigationStartingEventArgs args)
    {
        if (Uri.TryCreate(args.Uri, UriKind.Absolute, out Uri? uri)
            && uri.Scheme == Uri.UriSchemeHttps
            && string.Equals(uri.Host, VirtualHostName, StringComparison.OrdinalIgnoreCase))
        {
            return;
        }

        args.Cancel = true;
    }

    private static void HandleNewWindowRequested(object? sender, CoreWebView2NewWindowRequestedEventArgs args)
    {
        args.Handled = true;
        if (!Uri.TryCreate(args.Uri, UriKind.Absolute, out Uri? uri)) return;
        if (uri.Scheme != Uri.UriSchemeHttps) return;
        if (string.Equals(uri.Host, VirtualHostName, StringComparison.OrdinalIgnoreCase)) return;

        try
        {
            Process.Start(new ProcessStartInfo(uri.AbsoluteUri) { UseShellExecute = true });
        }
        catch
        {
            // Ignore shell launch errors for external links.
        }
    }

    private void HandleWebMessageReceived(object? sender, CoreWebView2WebMessageReceivedEventArgs args)
    {
        try
        {
            using JsonDocument doc = JsonDocument.Parse(args.WebMessageAsJson);
            if (doc.RootElement.ValueKind != JsonValueKind.Object) return;
            if (!doc.RootElement.TryGetProperty("type", out JsonElement typeElement)) return;
            if (!string.Equals(typeElement.GetString(), "theme-change", StringComparison.Ordinal)) return;
            if (!doc.RootElement.TryGetProperty("isDarkMode", out JsonElement darkElement)) return;
            if (darkElement.ValueKind is not (JsonValueKind.True or JsonValueKind.False)) return;

            ApplyTheme(darkElement.GetBoolean());
        }
        catch
        {
            // Ignore malformed messages.
        }
    }

    private void ApplyTheme(bool isDarkMode)
    {
        _isDarkMode = isDarkMode;
        Color background = WindowThemeHelper.GetBackgroundColor(isDarkMode);
        BackColor = background;
        _webView.DefaultBackgroundColor = background;
        WindowThemeHelper.ApplyTitleBarTheme(Handle, isDarkMode);
        WindowThemeHelper.SaveDarkModePreference(isDarkMode);
    }
}
