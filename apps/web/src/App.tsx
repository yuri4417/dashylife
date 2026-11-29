import { useEffect, useRef, useState } from 'react';
import { Routine } from './components/routine/Routine';
import { GameList } from './components/GameList';
import { TodoList } from './components/TodoList';
import { Dashboard } from './components/home/Dashboard';
import { Topbar } from './components/layout/Topbar';
import { Sidebar } from './components/layout/Sidebar';
import { navigationItems, readLocation, rememberSection, sectionItem } from './components/layout/navigation';
import { ImportModal, ImportReviewModal } from './components/settings/ImportModals';
import { AppearanceSettings } from './components/settings/AppearanceSettings';
import { ErrorState, LoadingState } from './components/ui/States';
import {
  GamelistSettingsPanel,
  McpSettingsPanel,
  ServicesSettingsCard,
} from './components/settings/SettingsPanels';
import { useAppSettings } from './hooks/useAppSettings';
import { useCollection } from './hooks/useCollection';
import { useGameImport } from './hooks/useGameImport';
import { usePanoramaTheme } from './hooks/usePanoramaTheme';
import { fetchGames, fetchTodos, watchTodos } from './utils/api';

function App() {
  const appearance = usePanoramaTheme();
  const [location, setLocation] = useState(readLocation);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [newPlatform, setNewPlatform] = useState('');
  const mainRef = useRef<HTMLElement>(null);
  const focusPage = useRef(false);

  useEffect(() => {
    const navigate = () => {
      focusPage.current = true;
      setLocation(readLocation());
    };
    window.addEventListener('hashchange', navigate);
    return () => window.removeEventListener('hashchange', navigate);
  }, []);

  const {
    settings,
    error: settingsError,
    saving: savingSettings,
    load: loadSettings,
    updateGamelistSettings,
    updateTodolistEnabled,
    updateRoutineEnabled,
    togglePlatformVisibility,
    removePlatform,
    addPlatform,
  } = useAppSettings();

  const menuItems = navigationItems(settings);
  const sectionAvailable = menuItems.some((item) => item.id === location.section);
  const activeSection = settings && !sectionAvailable ? 'home' : location.section;
  const active = sectionItem(activeSection) ?? menuItems[0];
  const moduleRoute = location.section === 'todo' || location.section === 'routine' || location.section === 'gamelist';
  const moduleSettingsPending = settings === null && !settingsError && moduleRoute;
  const moduleSettingsFailed = settings === null && !!settingsError && moduleRoute;

  useEffect(() => {
    if (!settings) return;
    if (!sectionAvailable) {
      rememberSection('home');
      if (location.section !== 'home') {
        setLocation({ section: 'home', date: undefined, view: undefined, gameId: undefined });
        window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}#inicio`);
      }
      return;
    }
    rememberSection(location.section);
  }, [settings, sectionAvailable, location.section]);

  useEffect(() => {
    document.title = `${active.label} | DashyLife`;
    if (!focusPage.current) return;
    focusPage.current = false;
    mainRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [active.label, location]);

  const todosEnabled = settings?.todolist.enabled === true || settings?.routine.enabled === true;
  const todos = useCollection(fetchTodos, todosEnabled, 'Não foi possível carregar as tarefas.');
  const games = useCollection(fetchGames, settings?.gamelist.enabled === true, 'Não foi possível carregar os jogos.');

  useEffect(() => {
    if (todosEnabled) return watchTodos(todos.refresh);
  }, [todosEnabled, todos.refresh]);

  const {
    importModalOpen,
    importFile,
    importErrors,
    showImportReview,
    validImports,
    inProgress: importing,
    setImportModalOpen,
    setImportFile,
    processImport,
    applyValidImports,
    resetImport,
    closeImportModal,
  } = useGameImport(games.refresh);

  const handleAddPlatform = async () => {
    if (await addPlatform(newPlatform)) setNewPlatform('');
  };

  return (
    <div className="app-shell" data-sidebar-collapsed={sidebarCollapsed} style={appearance.style}>
      <a className="skip-link" href="#conteudo" onClick={(event) => {
        event.preventDefault();
        mainRef.current?.focus();
      }}>Ir para o conteúdo</a>
      <Sidebar menuItems={menuItems} activeSection={activeSection} collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed((collapsed) => !collapsed)} />

      <div className="panorama-workspace">
        <Topbar section={active.label} moduleCount={settings ? menuItems.length - 2 : null} />
        <main id="conteudo" ref={mainRef} tabIndex={-1} className="panorama-content">
          {moduleSettingsPending ? <LoadingState /> : moduleSettingsFailed ? <ErrorState message={settingsError!} onRetry={loadSettings} /> : <>
            {activeSection === 'home' && <Dashboard settings={settings} settingsError={settingsError} loadSettings={loadSettings} todos={todos} games={games} />}
            {activeSection === 'routine' && <Routine key={`${location.date?.getTime() ?? 'today'}:${location.view ?? 'default'}`} collection={todos} initialDate={location.date} initialView={location.view} />}
            {activeSection === 'todo' && <TodoList collection={todos} />}
            {activeSection === 'gamelist' && settings && <GameList key={location.gameId ?? 'library'} collection={games} settings={settings.gamelist} initialGameId={location.gameId} />}

            {activeSection === 'settings' && (
              <div className="settings-page">
              <header className="page-heading"><div><h1>Configurações</h1><p>Ajuste a aparência e os módulos do seu espaço.</p></div></header>
              <div className="settings-layout">
                <AppearanceSettings
                  theme={appearance.theme}
                  accent={appearance.accent}
                  customAccent={appearance.customAccent}
                  onThemeChange={appearance.changeTheme}
                  onAccentChange={appearance.changeAccent}
                  onResetAccent={appearance.resetAccent}
                />
                {settingsError && <ErrorState message={settingsError} onRetry={loadSettings} />}
                {settings ? (
                  <>
                    <ServicesSettingsCard
                      settings={settings}
                      saving={savingSettings}
                      onToggleGamelist={(enabled) => void updateGamelistSettings((prev) => ({ ...prev, enabled }))}
                      onToggleTodolist={updateTodolistEnabled}
                      onToggleRoutine={updateRoutineEnabled}
                    />
                    {settings.gamelist.enabled && (
                      <GamelistSettingsPanel
                        settings={settings}
                        saving={savingSettings}
                        newPlatform={newPlatform}
                        onNewPlatformChange={setNewPlatform}
                        onAddPlatform={handleAddPlatform}
                        onTogglePlatform={togglePlatformVisibility}
                        onRemovePlatform={removePlatform}
                        onImportClick={() => setImportModalOpen(true)}
                      />
                    )}
                  </>
                ) : !settingsError && <LoadingState />}
                <McpSettingsPanel />
              </div>
              </div>
            )}
          </>}
        </main>
      </div>

      {importModalOpen && (
        <ImportModal
          file={importFile}
          inProgress={importing}
          onFileChange={setImportFile}
          onClose={closeImportModal}
          onProcess={processImport}
        />
      )}
      {showImportReview && (
        <ImportReviewModal errors={importErrors} validImports={validImports} inProgress={importing} onClose={resetImport} onApply={applyValidImports} />
      )}
    </div>
  );
}

export default App;
