import React, { useState } from 'react';
import { LifeOSProvider, useLifeOS } from './state/LifeOSContext';
import { AppShell } from './components/AppShell';
import { OnboardingView } from './components/OnboardingView';
import { ScheduleAdjustModal } from './components/ScheduleAdjustModal';
import { TaskFormModal } from './components/TaskFormModal';
import { HomeworkModal } from './components/HomeworkModal';
import { ToastAndLevelUpOverlays } from './components/ui/Overlays';
import { HomeView } from './views/HomeView';
import { HomeworkView } from './views/HomeworkView';
import { CalendarView } from './views/CalendarView';
import { QuestsView } from './views/QuestsView';
import { NotesView } from './views/NotesView';
import { ProgressView } from './views/ProgressView';
import { WellbeingView } from './views/WellbeingView';
import { ProfileView } from './views/ProfileView';
import { HomeworkItem, Task } from './types';
import { toLocalDateString } from './lib/date';

function LifeOSAppContent() {
  const { ready, profile, activeSection, selectedDate } = useLifeOS();
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [homeworkModalOpen, setHomeworkModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [editingHomework, setEditingHomework] = useState<HomeworkItem | null>(null);
  const [taskDefaultDate, setTaskDefaultDate] = useState(toLocalDateString());

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#090B0E] text-slate-300">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/10 border-t-[var(--accent)]" />
          <span className="font-display text-xs tracking-widest uppercase text-slate-500">
            Loading LIFEO
          </span>
        </div>
      </div>
    );
  }

  if (!profile.onboardingCompleted) {
    return (
      <>
        <OnboardingView />
        <ToastAndLevelUpOverlays />
      </>
    );
  }

  const openAddTask = (dateStr?: string) => {
    setEditingTask(null);
    setTaskDefaultDate(dateStr ?? selectedDate ?? toLocalDateString());
    setTaskModalOpen(true);
  };

  const openEditTask = (task: Task) => {
    setEditingTask(task);
    setTaskDefaultDate(task.taskDate);
    setTaskModalOpen(true);
  };

  const openAddHomework = () => {
    setEditingHomework(null);
    setHomeworkModalOpen(true);
  };

  const openEditHomework = (hw: HomeworkItem) => {
    setEditingHomework(hw);
    setHomeworkModalOpen(true);
  };

  return (
    <AppShell
      onQuickAddTask={() => openAddTask()}
      onOpenScheduleStudio={() => setScheduleModalOpen(true)}
    >
      {activeSection === 'home' && (
        <HomeView
          onAddHomework={openAddHomework}
          onEditHomework={openEditHomework}
          onOpenScheduleStudio={() => setScheduleModalOpen(true)}
        />
      )}
      {activeSection === 'homework' && (
        <HomeworkView
          onAddHomework={openAddHomework}
          onEditHomework={openEditHomework}
        />
      )}
      {activeSection === 'calendar' && (
        <CalendarView
          onAddTask={(d) => openAddTask(d)}
          onEditTask={openEditTask}
          onOpenScheduleStudio={() => setScheduleModalOpen(true)}
        />
      )}
      {activeSection === 'quests' && <QuestsView />}
      {activeSection === 'notes' && <NotesView />}
      {activeSection === 'progress' && <ProgressView />}
      {activeSection === 'wellbeing' && <WellbeingView />}
      {activeSection === 'profile' && <ProfileView />}

      <TaskFormModal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        initialTask={editingTask}
        defaultDate={taskDefaultDate}
      />
      <HomeworkModal
        open={homeworkModalOpen}
        onClose={() => setHomeworkModalOpen(false)}
        initialItem={editingHomework}
      />
      <ScheduleAdjustModal
        open={scheduleModalOpen}
        onClose={() => setScheduleModalOpen(false)}
      />
      <ToastAndLevelUpOverlays />
    </AppShell>
  );
}

export default function App() {
  return (
    <LifeOSProvider>
      <LifeOSAppContent />
    </LifeOSProvider>
  );
}
