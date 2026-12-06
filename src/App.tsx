import { useState } from "react";
import { Modal } from "./components/Modal";

/** Placeholder shell: a play area, and a toolbar at the bottom for thumbs. */
export function App() {
  const [about, setAbout] = useState(false);

  return (
    <div className="app">
      <main className="stage">
        <div className="moon" aria-hidden="true" />
        <h1>Moonshine</h1>
        <p className="muted">Coming soon.</p>
      </main>

      <footer className="toolbar">
        <div className="info">
          <span className="muted">Moonshine</span>
        </div>
        <div className="buttons">
          <button onClick={() => setAbout(true)}>About</button>
        </div>
      </footer>

      {about && (
        <Modal title="Moonshine" onClose={() => setAbout(false)}>
          <p>A new game, still taking shape.</p>
          <div className="actions">
            <button className="primary" onClick={() => setAbout(false)}>
              OK
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
