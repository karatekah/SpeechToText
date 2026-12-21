using System;
using System.Runtime.InteropServices;
using System.Text;
using System.Windows.Automation;

// This process runs outside Electron so a slow accessibility provider cannot block the UI.
sealed class Target
{
    [DllImport("user32.dll")]
    static extern IntPtr GetForegroundWindow();

    [DllImport("user32.dll")]
    static extern uint GetWindowThreadProcessId(IntPtr window, out int processId);

    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    static extern int GetClassName(IntPtr window, StringBuilder name, int capacity);

    [DllImport("user32.dll")]
    static extern IntPtr GetAncestor(IntPtr window, uint flags);

    [DllImport("user32.dll")]
    static extern int GetWindowLong(IntPtr window, int index);

    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    static extern IntPtr SendMessageTimeout(IntPtr window, uint message, IntPtr wParam,
        string text, uint flags, uint timeout, out IntPtr result);

    // INPUT on Windows x64. Only the Unicode keyboard fields are populated.
    [StructLayout(LayoutKind.Explicit, Size = 40)]
    struct Input
    {
        [FieldOffset(0)] public uint Type;
        [FieldOffset(10)] public ushort Scan;
        [FieldOffset(12)] public uint Flags;
    }

    [DllImport("user32.dll")]
    static extern uint SendInput(uint count, Input[] inputs, int size);

    [DllImport("user32.dll")]
    static extern short GetAsyncKeyState(int key);

    public readonly IntPtr Window;
    public readonly int ProcessId;
    readonly AutomationElement field;

    Target(IntPtr window, int processId, AutomationElement field)
    {
        Window = window;
        ProcessId = processId;
        this.field = field;
    }

    static bool IsTextField(AutomationElement element, int pid)
    {
        if (element == null || element.Current.ProcessId != pid ||
            !element.Current.HasKeyboardFocus || !element.Current.IsEnabled ||
            element.Current.IsPassword) return false;
        var type = element.Current.ControlType;
        return type == ControlType.Edit || type == ControlType.Document;
    }

    public static Target Capture(int ownProcess)
    {
        var window = GetForegroundWindow();
        int pid;
        if (window == IntPtr.Zero || GetWindowThreadProcessId(window, out pid) == 0 ||
            pid == ownProcess) return null;

        var field = AutomationElement.FocusedElement;
        if (!IsTextField(field, pid) || GetForegroundWindow() != window) return null;
        return new Target(window, pid, field);
    }

    bool StillFocused()
    {
        var current = AutomationElement.FocusedElement;
        if (!IsTextField(current, ProcessId) || !Automation.Compare(field, current)) return false;
        // Do not interrupt a mouse selection or a held keyboard shortcut.
        foreach (int key in new[] { 1, 2, 16, 17, 18, 91, 92 })
            if (GetAsyncKeyState(key) < 0) return false;
        return GetForegroundWindow() == Window;
    }

    // Browser and WPF fields often share a window handle with the rest of the page.
    bool TypeText(AutomationElement current, string text)
    {
        var readOnly = current.GetCurrentPropertyValue(ValuePattern.IsReadOnlyProperty, true);
        if (readOnly == AutomationElement.NotSupported)
        {
            object pattern;
            if (!current.TryGetCurrentPattern(TextPattern.Pattern, out pattern)) return false;
            readOnly = ((TextPattern)pattern).DocumentRange.GetAttributeValue(TextPattern.IsReadOnlyAttribute);
        }
        if (!false.Equals(readOnly)) return false;

        const uint KEYBOARD = 1, UNICODE = 4, UP = 2;
        var events = new Input[text.Length * 2];
        for (int i = 0; i < text.Length; i++)
        {
            events[2*i] = new Input { Type = KEYBOARD, Scan = text[i], Flags = UNICODE };
            events[2*i+1] = new Input { Type = KEYBOARD, Scan = text[i], Flags = UNICODE | UP };
        }
        return StillFocused() &&
            SendInput((uint)events.Length, events, Marshal.SizeOf(typeof(Input))) == events.Length;
    }

    public bool Insert(string text)
    {
        if (String.IsNullOrWhiteSpace(text) || GetForegroundWindow() != Window) return false;
        foreach (char ch in text) if (Char.IsControl(ch)) return false;
        var current = AutomationElement.FocusedElement;
        if (current == null || !Automation.Compare(field, current)) return false;

        var handle = new IntPtr(current.Current.NativeWindowHandle);
        var name = new StringBuilder(128);
        if (handle != IntPtr.Zero && GetClassName(handle, name, name.Capacity) == 0) return false;
        var type = name.ToString().ToLowerInvariant();
        if (type != "edit" && !type.StartsWith("windowsforms10.edit.") &&
            !type.StartsWith("richedit")) return TypeText(current, text);

        const int GWL_STYLE = -16, ES_PASSWORD = 0x20, ES_READONLY = 0x800;
        const uint GA_ROOT = 2, EM_REPLACESEL = 0xC2, SMTO_ABORTIFHUNG = 2;
        if ((GetWindowLong(handle, GWL_STYLE) & (ES_PASSWORD | ES_READONLY)) != 0 ||
            GetAncestor(handle, GA_ROOT) != Window || !StillFocused()) return false;

        // Address this control directly, preserve undo and leave the clipboard untouched.
        IntPtr result;
        return SendMessageTimeout(handle, EM_REPLACESEL, new IntPtr(1), text,
            SMTO_ABORTIFHUNG, 500, out result) != IntPtr.Zero;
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
                if (command == "capture")
                {
                    target = Capture(owner);
                    Console.WriteLine(target == null ? "skip" : "ready");
                    continue;
                }
                var destination = target;
                target = null;
                bool inserted = destination != null && command.StartsWith("insert ") &&
                    destination.Insert(Encoding.UTF8.GetString(Convert.FromBase64String(command.Substring(7))));
                Console.WriteLine(inserted ? "ok" : "skip");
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
