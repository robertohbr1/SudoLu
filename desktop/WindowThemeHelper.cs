using System.Runtime.InteropServices;
using Microsoft.Win32;

namespace SudoLu.Desktop;

/// <summary>
/// Manages startup theme detection, persistent theme cache, and Windows title bar styling
/// so the native window matches the React UI before WebView2 finishes loading.
/// </summary>
internal static class WindowThemeHelper
{
    private const int DwmwaUseImmersiveDarkMode = 20;
    private const int DwmwaUseImmersiveDarkModeBefore20H1 = 19;
    private const string PersonalizeRegistryPath =
        @"HKEY_CURRENT_USER\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize";

    private static readonly Color LightBackground = Color.FromArgb(241, 245, 249); // Tailwind slate-100
    private static readonly Color DarkBackground = Color.FromArgb(2, 6, 23);     // Tailwind slate-950

    [DllImport("dwmapi.dll", PreserveSig = true)]
    private static extern int DwmSetWindowAttribute(
        IntPtr hwnd,
        int attr,
        ref int attrValue,
        int attrSize);

    public static string GetAppDataDirectory()
    {
        string localAppData = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
        return Path.Combine(localAppData, "SudoLu");
    }

    public static bool LoadInitialDarkMode()
    {
        try
        {
            string themeFile = GetThemeCachePath();
            if (File.Exists(themeFile))
            {
                string cached = File.ReadAllText(themeFile).Trim();
                if (string.Equals(cached, "dark", StringComparison.OrdinalIgnoreCase)) return true;
                if (string.Equals(cached, "light", StringComparison.OrdinalIgnoreCase)) return false;
            }
        }
        catch
        {
            // Ignore cache read failures and fall back to Windows system preference.
        }

        return IsWindowsDarkModeEnabled();
    }

    public static void SaveDarkModePreference(bool isDarkMode)
    {
        try
        {
            Directory.CreateDirectory(GetAppDataDirectory());
            File.WriteAllText(GetThemeCachePath(), isDarkMode ? "dark" : "light");
        }
        catch
        {
            // Non-critical cache; UI state still persists inside WebView2 localStorage.
        }
    }

    public static Color GetBackgroundColor(bool isDarkMode) =>
        isDarkMode ? DarkBackground : LightBackground;

    public static void ApplyTitleBarTheme(IntPtr windowHandle, bool isDarkMode)
    {
        if (windowHandle == IntPtr.Zero) return;

        int useDark = isDarkMode ? 1 : 0;
        try
        {
            int result = DwmSetWindowAttribute(
                windowHandle,
                DwmwaUseImmersiveDarkMode,
                ref useDark,
                Marshal.SizeOf<int>());

            if (result != 0)
            {
                _ = DwmSetWindowAttribute(
                    windowHandle,
                    DwmwaUseImmersiveDarkModeBefore20H1,
                    ref useDark,
                    Marshal.SizeOf<int>());
            }
        }
        catch
        {
            // Ignore on older Windows builds that do not support DWM immersive dark mode.
        }
    }

    private static string GetThemeCachePath() =>
        Path.Combine(GetAppDataDirectory(), "theme.txt");

    private static bool IsWindowsDarkModeEnabled()
    {
        try
        {
            object? value = Registry.GetValue(PersonalizeRegistryPath, "AppsUseLightTheme", null);
            return value is int lightThemeFlag && lightThemeFlag == 0;
        }
        catch
        {
            return false;
        }
    }
}
