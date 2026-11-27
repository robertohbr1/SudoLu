using System.Diagnostics;
using System.Runtime.InteropServices;

namespace SudoLu.Desktop;

internal static class Program
{
    private const int SwRestore = 9;

    [DllImport("user32.dll")]
    private static extern bool SetForegroundWindow(IntPtr hWnd);

    [DllImport("user32.dll")]
    private static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);

    [DllImport("user32.dll")]
    private static extern bool IsIconic(IntPtr hWnd);

    [STAThread]
    private static void Main()
    {
        using Mutex singleInstanceMutex = new(
            initiallyOwned: true,
            name: @"Local\SudoLu_SingleInstance_Mutex",
            createdNew: out bool isFirstInstance);

        if (!isFirstInstance)
        {
            FocusExistingInstanceWindow();
            return;
        }

        ApplicationConfiguration.Initialize();
        Application.Run(new MainForm());
    }

    private static void FocusExistingInstanceWindow()
    {
        using Process current = Process.GetCurrentProcess();
        Process[] peers = Process.GetProcessesByName(current.ProcessName);
        foreach (Process peer in peers)
        {
            using (peer)
            {
                if (peer.Id == current.Id) continue;
                IntPtr handle = peer.MainWindowHandle;
                if (handle == IntPtr.Zero) continue;

                if (IsIconic(handle))
                {
                    _ = ShowWindow(handle, SwRestore);
                }
                _ = SetForegroundWindow(handle);
                break;
            }
        }
    }
}
