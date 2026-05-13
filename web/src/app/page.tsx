'use client';
import { useState } from 'react';
import Sidebar from '@/components/Sidebar';
import ChatPanel from '@/components/ChatPanel';
import DrivePanel from '@/components/DrivePanel';
import ProjectsPanel from '@/components/ProjectsPanel';
import ProjectDetail from '@/components/ProjectDetail';

export type View = 'chat' | 'drive' | 'notebook' | 'projects';

export interface Project {
  id: string;
  name: string;
  description?: string;
  created_at: string;
}

export default function Home() {
  const [view, setView] = useState<View>('chat');
  const [selectedFiles, setSelectedFiles] = useState<{id: string; name: string; mimeType: string}[]>([]);
  const [activeProject, setActiveProject] = useState<Project | null>(null);

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      <Sidebar view={view} setView={setView} activeProject={activeProject} />
      <main style={{ flex: 1, overflow: 'hidden', display: 'flex' }}>

        {view === 'chat' && <ChatPanel mode="general" />}

        {view === 'notebook' && (
          <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
            <DrivePanel selectedFiles={selectedFiles} setSelectedFiles={setSelectedFiles} />
            <ChatPanel mode="notebook" selectedFiles={selectedFiles} />
          </div>
        )}

        {view === 'drive' && (
          <DrivePanel selectedFiles={selectedFiles} setSelectedFiles={setSelectedFiles} fullWidth />
        )}

        {view === 'projects' && !activeProject && (
          <ProjectsPanel onSelectProject={setActiveProject} />
        )}

        {view === 'projects' && activeProject && (
          <ProjectDetail
            project={activeProject}
            onBack={() => setActiveProject(null)}
          />
        )}

      </main>
    </div>
  );
}