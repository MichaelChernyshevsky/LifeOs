import { getData, saveData, type TimerData } from "./data";

const RUNTIME_KEYS = {
  sessions: "lifeos:timer:sessions",
  activities: "lifeos:timer:activities",
  pomodoroSettings: "lifeos:timer:pomodoro-settings"
} as const;

type TimerRuntimeBackup = {
  sessions: unknown[] | null;
  activities: unknown[] | null;
};

export interface TimerPackageBackup {
  data: {
    module: TimerData;
    runtime: TimerRuntimeBackup;
  };
  settings: {
    pomodoro: unknown | null;
  };
  styles: null;
}

function readStoredJson(key: string): unknown | null {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? null : JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * LifeOS package capability: backup.
 * Both the React module storage and the runtime-widget storage are included:
 * they are separate stores in the current Timer package.
 */
export async function exportData(): Promise<TimerPackageBackup> {
  return {
    data: {
      module: getData(),
      runtime: {
        sessions: Array.isArray(readStoredJson(RUNTIME_KEYS.sessions))
          ? readStoredJson(RUNTIME_KEYS.sessions) as unknown[]
          : null,
        activities: Array.isArray(readStoredJson(RUNTIME_KEYS.activities))
          ? readStoredJson(RUNTIME_KEYS.activities) as unknown[]
          : null
      }
    },
    settings: {
      pomodoro: readStoredJson(RUNTIME_KEYS.pomodoroSettings)
    },
    styles: null
  };
}

export async function importData(backup: TimerPackageBackup | unknown): Promise<void> {
  if (!backup || typeof backup !== "object") {
    throw new Error("Некорректные данные резервной копии Timer");
  }

  const value = backup as Partial<TimerPackageBackup> & {
    version?: number;
    activities?: unknown[];
    history?: unknown[];
  };

  // Support the previous Timer backup shape to avoid breaking older exports.
  if (value.version === 1 && Array.isArray(value.activities) && Array.isArray(value.history)) {
    const legacy = value as { activities: TimerData["activities"]; history: TimerData["history"] };
    saveData({ activities: legacy.activities, history: legacy.history });
    localStorage.removeItem(RUNTIME_KEYS.sessions);
    localStorage.removeItem(RUNTIME_KEYS.activities);
    localStorage.removeItem(RUNTIME_KEYS.pomodoroSettings);
    window.dispatchEvent(new Event("lifeos:timer-updated"));
    return;
  }

  const payload = value.data;
  if (
    !payload ||
    typeof payload !== "object" ||
    !payload.module ||
    typeof payload.module !== "object" ||
    !Array.isArray(payload.module.activities) ||
    !Array.isArray(payload.module.history)
  ) {
    throw new Error("Некорректные данные Timer");
  }

  const runtime = payload.runtime;
  if (
    !runtime ||
    typeof runtime !== "object" ||
    !(runtime.sessions === null || Array.isArray(runtime.sessions)) ||
    !(runtime.activities === null || Array.isArray(runtime.activities))
  ) {
    throw new Error("Некорректные runtime-данные Timer");
  }

  const settings = value.settings;
  if (!settings || typeof settings !== "object" || !("pomodoro" in settings)) {
    throw new Error("Некорректные настройки Timer");
  }

  // Validate everything before writing, so malformed backups do not partially restore.
  saveData(payload.module);

  if (runtime.sessions === null) localStorage.removeItem(RUNTIME_KEYS.sessions);
  else localStorage.setItem(RUNTIME_KEYS.sessions, JSON.stringify(runtime.sessions));

  if (runtime.activities === null) localStorage.removeItem(RUNTIME_KEYS.activities);
  else localStorage.setItem(RUNTIME_KEYS.activities, JSON.stringify(runtime.activities));

  if (settings.pomodoro === null) {
    localStorage.removeItem(RUNTIME_KEYS.pomodoroSettings);
  } else {
    localStorage.setItem(RUNTIME_KEYS.pomodoroSettings, JSON.stringify(settings.pomodoro));
  }

  window.dispatchEvent(new Event("lifeos:timer-updated"));
}

/** Clears module data and the separate runtime-widget stores, not the package. */
export async function clearData(): Promise<void> {
  localStorage.removeItem("lifeos.timer.data");
  localStorage.removeItem(RUNTIME_KEYS.sessions);
  localStorage.removeItem(RUNTIME_KEYS.activities);
  localStorage.removeItem(RUNTIME_KEYS.pomodoroSettings);
  window.dispatchEvent(new Event("lifeos:timer-updated"));
}
