
import React, { useState } from 'react';
import Header from './components/Header';
import HomePage from './components/HomePage';
import AreaPage from './components/AreaPage';
import BottomNavigation from './components/BottomNavigation';
import { Area, MenuSection } from './types';

const App: React.FC = () => {
  const [currentArea, setCurrentArea] = useState<Area | null>(null);
  const [homeSection, setHomeSection] = useState<MenuSection>('main');

  const handleNavigate = (area: Area) => {
    setCurrentArea(area);
    setHomeSection('spare_part'); // Ensure we return to the Select Area screen
  };

  const handleBackFromArea = () => {
    setCurrentArea(null);
    // homeSection remains 'spare_part' so user lands on Select Area
  };

  const handleGoHomeFull = () => {
    setCurrentArea(null);
    setHomeSection('main'); // Reset to main menu
  };

  const handleBottomNavNavigate = (section: MenuSection) => {
    setCurrentArea(null);
    setHomeSection(section);
  };

  // Show bottom nav if we are NOT on the main landing page
  // i.e., show if we are in an area OR if we are in a sub-section of home (like spare_part select area)
  const showBottomNav = currentArea !== null || homeSection !== 'main';

  return (
    <div className={`min-h-screen bg-charcoal text-cream font-sans selection:bg-pale-yellow selection:text-charcoal ${showBottomNav ? 'pb-24' : ''}`}>
      <Header onGoHome={handleGoHomeFull} />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {currentArea ? (
          <AreaPage 
            area={currentArea} 
            onBack={handleBackFromArea} 
            onNavigate={handleNavigate}
          />
        ) : (
          <HomePage 
            onNavigate={handleNavigate} 
            currentSection={homeSection}
            onSectionChange={setHomeSection}
          />
        )}
      </main>
      
      {showBottomNav && (
        <BottomNavigation 
            currentSection={homeSection} 
            onNavigate={handleBottomNavNavigate} 
        />
      )}
    </div>
  );
};

export default App;
