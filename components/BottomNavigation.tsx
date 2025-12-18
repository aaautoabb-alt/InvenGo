
import React from 'react';
import { MenuSection } from '../types';
import { HomeIcon, ShieldCheckIcon, CogIcon, LinkIcon } from './icons';

interface BottomNavigationProps {
  currentSection: MenuSection;
  onNavigate: (section: MenuSection) => void;
}

const BottomNavigation: React.FC<BottomNavigationProps> = ({ currentSection, onNavigate }) => {
  const navItems: { id: MenuSection; label: string; icon: React.ReactElement }[] = [
    { id: 'main', label: 'Home', icon: <HomeIcon className="w-6 h-6" /> },
    { id: 'pm', label: 'PM', icon: <ShieldCheckIcon className="w-6 h-6" /> },
    { id: 'spare_part', label: 'Spare Part', icon: <CogIcon className="w-6 h-6" /> },
    { id: 'connection', label: 'Connection', icon: <LinkIcon className="w-6 h-6" /> },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-charcoal border-t border-teal/50 shadow-2xl z-50 pb-safe">
      <div className="flex justify-around items-center h-16 max-w-7xl mx-auto px-2">
        {navItems.map((item) => {
             const isActive = currentSection === item.id;
             return (
                 <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`flex flex-col items-center justify-center w-full h-full space-y-1 transition-colors duration-200 ${isActive ? 'text-pale-yellow' : 'text-cream/60 hover:text-cream'}`}
                 >
                    {item.icon}
                    <span className="text-[10px] font-medium tracking-wide">{item.label}</span>
                 </button>
             )
        })}
      </div>
    </div>
  );
};

export default BottomNavigation;
