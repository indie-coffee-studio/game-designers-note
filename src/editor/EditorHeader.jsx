import { idToPath } from '@/config/nav.js';
import { Icon } from '@/components/Icon.jsx';
import styles from './EditorHeader.module.css';

export function EditorHeader({ isDirty, onSaveNav, pageId }) {
  return (
    <header className={styles.header}>
      <div className={styles.brand}>
        <Icon name="clone" className={styles.icon} />
        <span className={styles.title}>Game Design Brew Log</span>
        {isDirty && <span className={styles.dirty}>Unsaved</span>}
      </div>
      <div className={styles.actions}>
        <button
          className={styles.saveNavBtn}
          onClick={onSaveNav}
          title="Save navigation structure"
        >
          Save Nav
        </button>
        <a
          href={idToPath[pageId] || '/'}
          className={styles.siteLink}
          target="_blank"
          rel="noreferrer"
        >
          View Site
        </a>
      </div>
    </header>
  );
}
