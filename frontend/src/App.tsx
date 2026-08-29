import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { BottomNav } from '@components/navigation/BottomNav';
import { SplashScreen } from '@screens/SplashScreen';
import { AuthScreen } from '@screens/AuthScreen';
import { HomeScreen } from '@screens/HomeScreen';
import { CreateGroupScreen } from '@screens/CreateGroupScreen';
import { JoinGroupScreen } from '@screens/JoinGroupScreen';
import { LobbyScreen } from '@screens/LobbyScreen';
import { MafiaGameScreen } from '@screens/MafiaGameScreen';
import { VotingScreen } from '@screens/VotingScreen';
import { ResultsScreen } from '@screens/ResultsScreen';
import { AIMissionScreen } from '@screens/AIMissionScreen';
import { ProfileScreen } from '@screens/ProfileScreen';

const navRoutes = ['/home', '/games', '/create', '/lobby', '/profile'];

const App: React.FC = () => {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-background-primary text-content-primary font-sans antialiased">
        <Routes>
          <Route path="/" element={<SplashScreen />} />
          <Route path="/auth" element={<AuthScreen />} />
          <Route path="/home" element={<HomeScreen />} />
          <Route path="/games" element={<HomeScreen />} />
          <Route path="/create" element={<CreateGroupScreen />} />
          <Route path="/join" element={<JoinGroupScreen />} />
          <Route path="/lobby" element={<LobbyScreen />} />
          <Route path="/mafia" element={<MafiaGameScreen />} />
          <Route path="/voting" element={<VotingScreen />} />
          <Route path="/results" element={<ResultsScreen />} />
          <Route path="/ai-mission" element={<AIMissionScreen />} />
          <Route path="/profile" element={<ProfileScreen />} />
          <Route path="*" element={<Navigate to="/home" replace />} />
        </Routes>

        {/* Bottom Nav - only show on main routes */}
        <NavBarWrapper />
      </div>
    </BrowserRouter>
  );
};

const NavBarWrapper: React.FC = () => {
  const location = window.location.pathname;
  const showNav = navRoutes.includes(location);
  
  if (!showNav) return null;
  return <BottomNav />;
};

export default App;
