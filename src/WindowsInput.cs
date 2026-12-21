using System;
using System.Runtime.InteropServices;
using System.Windows.Automation;

// This process runs outside Electron so a slow accessibility provider cannot block the UI.
sealed class Target
{
    [DllImport("user32.dll")]
    static extern IntPtr GetForegroundWindow();

    [DllImport("user32.dll")]
    static extern uint GetWindowThreadProcessId(IntPtr window, out int processId);

    public readonly IntPtr Window;
    public readonly int ProcessId;
    readonly AutomationElement field;

    Target(IntPtr window, int processId, AutomationElement field)
    {
        Window = window;
        ProcessId = processId;
        this.field = field;
    }

    public static Target Capture(int ownProcess)
    {
        var window = GetForegroundWindow();
        int pid;
        if (window == IntPtr.Zero || GetWindowThreadProcessId(window, out pid) == 0 ||
            pid == ownProcess) return null;

        var field = AutomationElement.FocusedElement;
        if (field == null || field.Current.ProcessId != pid || field.Current.IsPassword ||
            !field.Current.HasKeyboardFocus || GetForegroundWindow() != window) return null;
        return new Target(window, pid, field);
    }

    [MTAThread]
    static void Main(string[] args)
    {
        int owner = int.Parse(args[0]);
        Target target = null;
        string command;
        while ((command = Console.ReadLine()) != null)
        {
            if (command == "clear")
            {
                target = null;
                continue;
            }
            try
            {
                target = command == "capture" ? Capture(owner) : null;
                Console.WriteLine(target == null ? "skip" : "ready");
            }
            catch (Exception)
            {
                // Windows can remove a control during a UI Automation query.
                target = null;
                Console.WriteLine("skip");
            }
        }
    }
}
