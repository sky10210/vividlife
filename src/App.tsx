import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import { SetupWizard } from "./ui/SetupWizard";
import { Storefront } from "./ui/Storefront";
import { PlayScreen } from "./ui/PlayScreen";
import { PathScreen } from "./ui/PathScreen";
import { TeacherView } from "./ui/TeacherView";
import { LOCAL_SAVE_KEY, exportSave, importSave } from "./sim/save";
import { reduce } from "./sim/game";
import { categoriesComplete } from "./learn/progress";
import { shouldCountActive } from "./learn/timing";
import type { GameState } from "./sim/types";

function readLocal(): GameState | null {
  try {
    const raw = localStorage.getItem(LOCAL_SAVE_KEY);
    if (!raw) return null;
    return importSave(raw);
  } catch {
    return null;
  }
}

function destination(state: GameState): "path" | "play" {
  if (state.phase === "complete") return "play";
  if (state.path.assignment.unitIds.length === 0) return "play";
  if (!categoriesComplete(state)) return "path";
  if (state.path.assignment.capstone) return "play";
  return "path";
}

export default function App() {
  const [game, setGame] = useState<GameState | null>(null);
  const [screen, setScreen] = useState<"overview" | "setup" | "path" | "play" | "teacher">("overview");
  const [teacherFrom, setTeacherFrom] = useState<"overview" | "setup" | "path" | "play">("overview");
  const [studyArea, setStudyArea] = useState("path");
  const [hasSave, setHasSave] = useState(false);
  const lastInput = useRef(Date.now());

  useEffect(() => {
    const saved = readLocal();
    setHasSave(Boolean(saved));
  }, []);

  useEffect(() => {
    if (!game) return;
    localStorage.setItem(LOCAL_SAVE_KEY, exportSave(game));
    setHasSave(true);
  }, [game]);

  useEffect(() => {
    const mark = () => {
      lastInput.current = Date.now();
    };
    window.addEventListener("pointerdown", mark);
    window.addEventListener("keydown", mark);
    window.addEventListener("scroll", mark, true);
    return () => {
      window.removeEventListener("pointerdown", mark);
      window.removeEventListener("keydown", mark);
      window.removeEventListener("scroll", mark, true);
    };
  }, []);

  useEffect(() => {
    if (!game || screen === "setup" || screen === "teacher" || game.study.endedAt) return;
    const area = screen === "play" ? "capstone" : studyArea;
    const id = window.setInterval(() => {
      const visible = typeof document === "undefined" ? true : document.visibilityState === "visible";
      if (!shouldCountActive({ visible, idleMs: Date.now() - lastInput.current, idleAfterMs: game.study.idleAfterMs })) return;
      setGame((current) => (current ? reduce(current, { type: "record_active", deltaMs: 1000, area }) : current));
    }, 1000);
    return () => window.clearInterval(id);
  }, [game?.study.endedAt, game?.study.idleAfterMs, screen, studyArea, Boolean(game)]);

  function openLearner(state: GameState) {
    setGame(state);
    setScreen(destination(state));
  }

  function resume() {
    const saved = readLocal();
    if (!saved) return;
    openLearner(saved);
  }

  function importCode(code: string): string | null {
    try {
      openLearner(importSave(code));
      return null;
    } catch (error) {
      return error instanceof Error ? error.message : "That save code could not be read.";
    }
  }

  function restart() {
    localStorage.removeItem(LOCAL_SAVE_KEY);
    setGame(null);
    setHasSave(false);
    setScreen("setup");
  }

  function openTeacher(from: "overview" | "setup" | "path" | "play") {
    setTeacherFrom(from);
    setScreen("teacher");
  }

  const backTarget = teacherFrom === "overview" ? "overview" : teacherFrom !== "setup" && game ? teacherFrom : "setup";

  return (
    <Boundary>
      {screen === "teacher" ? (
        <TeacherView onBack={() => setScreen(backTarget)} />
      ) : screen === "path" && game ? (
        <PathScreen
          game={game}
          onChange={setGame}
          onCapstone={() => setScreen("play")}
          onTeacher={() => openTeacher("path")}
          onRestart={restart}
          onArea={setStudyArea}
        />
      ) : screen === "play" && game ? (
        <PlayScreen game={game} onChange={setGame} onRestart={restart} onTeacher={() => openTeacher("play")} />
      ) : screen === "setup" ? (
        <SetupWizard
          hasSave={hasSave}
          onStart={openLearner}
          onResume={resume}
          onImport={importCode}
          onTeacher={() => openTeacher("setup")}
        />
      ) : (
        <Storefront
          hasSave={hasSave}
          onPreview={() => setScreen("setup")}
          onResume={resume}
          onTeacher={() => openTeacher("overview")}
        />
      )}
    </Boundary>
  );
}

class Boundary extends Component<{ children: ReactNode }, { message: string | null }> {
  state = { message: null as string | null };

  static getDerivedStateFromError(error: Error) {
    return { message: error.message };
  }

  render() {
    if (this.state.message) {
      return (
        <main className="page" id="main">
          <section className="panel">
            <h1>This screen hit a problem</h1>
            <p>{this.state.message}</p>
            <p>Your last save code may still be in this browser. Reload the page to resume it.</p>
          </section>
        </main>
      );
    }
    return this.props.children;
  }
}
