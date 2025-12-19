
import React, { useState } from 'react';
import { Area, MenuSection } from '../types';
import { ShieldCheckIcon, CogIcon, LinkIcon, PlusCircleIcon, ClipboardListIcon } from './icons';
import SheetDataViewer from './SheetDataViewer';
import CreatePmUpsForm from './CreatePmUpsForm';
import CreatePmAc450Form from './CreatePmAc450Form';

interface HomePageProps {
  onNavigate: (area: Area) => void;
  currentSection: MenuSection;
  onSectionChange: (section: MenuSection) => void;
}

// URL for PM UPS Data.
const PM_UPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbyJyIjAF942lgL3vKvz3NhGnmtsQ-2GHjYBsiOcGDEzk9wvRYD8fqBWTbt_0DvC1y8yzQ/exec'; 
// URL for PM AC450 Controller Data.
const PM_AC450_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbyIVH1DSxSczYyAQ5D76lvqrc18cnL0RacpLMQyvJLH_UFpjnCMiHqz2D3u3lXbPqP4/exec';

const HomePage: React.FC<HomePageProps> = ({ onNavigate, currentSection, onSectionChange }) => {
  const [pmView, setPmView] = useState<'pm_ups' | 'pm_ac450' | null>(null);
  const [isCreatingPm, setIsCreatingPm] = useState(false);
  const [isCreatingAc450, setIsCreatingAc450] = useState(false);

  const MenuButton: React.FC<{ label: string; icon?: React.ReactElement; onClick: () => void; description?: string; isSmall?: boolean; variant?: 'yellow' | 'teal' }> = ({ label, icon, onClick, description, isSmall, variant = 'yellow' }) => (
    <button
      onClick={onClick}
      className={`${variant === 'yellow' ? 'bg-pale-yellow text-charcoal' : 'bg-teal text-cream'} hover:opacity-90 font-bold rounded-lg shadow-xl transform hover:-translate-y-1 transition-all duration-300 ease-in-out w-full text-center flex flex-col items-center justify-center h-full ${isSmall ? 'py-6 px-4' : 'py-10 px-6'}`}
    >
      {icon && icon}
      <span className={`${isSmall ? 'text-xl' : 'text-2xl'} tracking-wide ${isSmall ? 'mt-1' : 'mt-4'}`}>{label}</span>
      {description && <span className="text-sm font-normal mt-2 opacity-80">{description}</span>}
    </button>
  );

  const AreaSelectButton: React.FC<{ label: string; onClick: () => void }> = ({ label, onClick }) => (
    <button
      onClick={onClick}
      className="bg-teal hover:opacity-90 text-cream font-bold py-4 px-4 rounded-lg shadow-lg transform hover:-translate-y-1 transition-all duration-300 ease-in-out w-full text-center flex flex-col items-center justify-center h-full min-h-[90px]"
    >
      <span className="text-xl tracking-wide">{label}</span>
    </button>
  );

  const renderMain = () => (
     <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-5xl mx-auto">
        <MenuButton 
            label="PM" 
            description="Preventive Maintenance" 
            icon={<ShieldCheckIcon className="h-12 w-12 mb-2" />} 
            onClick={() => onSectionChange('pm')} 
            isSmall={true}
        />
        <MenuButton 
            label="Spare Part" 
            description="Parts & Equipment" 
            icon={<CogIcon className="h-12 w-12 mb-2" />} 
            onClick={() => onSectionChange('spare_part')} 
            isSmall={true}
        />
        <MenuButton 
            label="Connection List" 
            description="Field to DCS Connection" 
            icon={<LinkIcon className="h-12 w-12 mb-2" />} 
            onClick={() => onSectionChange('connection')} 
            isSmall={true}
        />
     </div>
  );

  const renderSpareParts = () => (
      <div className="space-y-6">
          <div className="w-full flex justify-start">
             <button onClick={() => onSectionChange('main')} className="bg-teal hover:opacity-90 text-cream font-bold py-2 px-4 rounded-lg flex items-center transition-colors duration-200">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
                Back to Main Menu
             </button>
          </div>
          
          <div className="text-center">
              <h2 className="text-2xl font-light text-pale-yellow pb-2">Inventory Management</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            <MenuButton 
                label={Area.PULP2} 
                icon={<ClipboardListIcon />}
                onClick={() => onNavigate(Area.PULP2)}
                isSmall={true}
                variant="teal"
            />
            <MenuButton 
                label={Area.NPP11} 
                icon={<ClipboardListIcon />}
                onClick={() => onNavigate(Area.NPP11)}
                isSmall={true}
                variant="teal"
            />
            <MenuButton 
                label={Area.EWTP} 
                icon={<ClipboardListIcon />}
                onClick={() => onNavigate(Area.EWTP)}
                isSmall={true}
                variant="teal"
            />
          </div>
      </div>
  );

  const renderPM = () => {
      if (pmView === 'pm_ups') {
          if (isCreatingPm) {
              return (
                  <div className="max-w-2xl mx-auto space-y-4">
                      <div className="w-full flex justify-start">
                        <button onClick={() => setIsCreatingPm(false)} className="bg-teal hover:opacity-90 text-cream font-bold py-2 px-4 rounded-lg flex items-center transition-colors duration-200">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                            Back to List
                        </button>
                      </div>
                      <CreatePmUpsForm 
                        scriptUrl={PM_UPS_SCRIPT_URL} 
                        onCancel={() => setIsCreatingPm(false)}
                      />
                  </div>
              );
          }

          return (
             <div className="space-y-4">
                <div className="w-full flex justify-between items-center">
                    <button onClick={() => setPmView(null)} className="bg-teal hover:opacity-90 text-cream font-bold py-2 px-4 rounded-lg flex items-center transition-colors duration-200">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                        Back
                    </button>
                    <button 
                        onClick={() => setIsCreatingPm(true)}
                        className="bg-pale-yellow hover:opacity-90 text-charcoal font-bold py-2 px-4 rounded-lg flex items-center shadow-lg transform hover:-translate-y-0.5 transition-all duration-200"
                    >
                        <PlusCircleIcon className="h-5 w-5 mr-2" />
                        Create New Entry
                    </button>
                </div>
                <SheetDataViewer 
                    title="PM UPS Data" 
                    area={Area.PULP2} 
                    dataType="pm_ups" 
                    customScriptUrl={PM_UPS_SCRIPT_URL} 
                />
             </div>
          );
      }

      if (pmView === 'pm_ac450') {
        if (isCreatingAc450) {
            return (
                <div className="max-w-2xl mx-auto space-y-4">
                    <div className="w-full flex justify-start">
                      <button onClick={() => setIsCreatingAc450(false)} className="bg-teal hover:opacity-90 text-cream font-bold py-2 px-4 rounded-lg flex items-center transition-colors duration-200">
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
                              <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
                          </svg>
                          Back to List
                      </button>
                    </div>
                    <CreatePmAc450Form 
                      scriptUrl={PM_AC450_SCRIPT_URL} 
                      onCancel={() => setIsCreatingAc450(false)}
                    />
                </div>
            );
        }

        return (
             <div className="space-y-4">
                <div className="w-full flex justify-between items-center">
                    <button onClick={() => setPmView(null)} className="bg-teal hover:opacity-90 text-cream font-bold py-2 px-4 rounded-lg flex items-center transition-colors duration-200">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                        Back
                    </button>
                    <button 
                        onClick={() => setIsCreatingAc450(true)}
                        className="bg-pale-yellow hover:opacity-90 text-charcoal font-bold py-2 px-4 rounded-lg flex items-center shadow-lg transform hover:-translate-y-0.5 transition-all duration-200"
                    >
                        <PlusCircleIcon className="h-5 w-5 mr-2" />
                        Create New Entry
                    </button>
                </div>
                <SheetDataViewer 
                    title="PM AC450 Controller Data" 
                    area={Area.PULP2} 
                    dataType="pm_ac450" 
                    customScriptUrl={PM_AC450_SCRIPT_URL} 
                />
             </div>
          );
      }

      return (
          <div className="space-y-2">
              <div className="w-full flex justify-start">
                 <button onClick={() => onSectionChange('main')} className="bg-teal hover:opacity-90 text-cream font-bold py-2 px-4 rounded-lg flex items-center transition-colors duration-200">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    Back
                 </button>
              </div>
              <h2 className="text-2xl font-light text-pale-yellow text-center pb-2">Preventive Maintenance (PM)</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-5xl mx-auto">
                <AreaSelectButton label="PM UPS" onClick={() => setPmView('pm_ups')} />
                <AreaSelectButton label="PM AC450 Controller" onClick={() => setPmView('pm_ac450')} />
                <AreaSelectButton label="UPS Analysis" onClick={() => alert("UPS Analysis feature coming soon")} />
              </div>
          </div>
      );
  };
  
  const renderPlaceholder = (title: string) => (
      <div className="space-y-2">
           <div className="w-full flex justify-start">
             <button onClick={() => onSectionChange('main')} className="bg-teal hover:opacity-90 text-cream font-bold py-2 px-4 rounded-lg flex items-center transition-colors duration-200">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
                Back
             </button>
          </div>
          <h2 className="text-2xl font-light text-pale-yellow text-center pb-2">{title}</h2>
          <div className="bg-charcoal/50 border border-teal/30 rounded-lg p-12 text-center">
              <p className="text-cream/70">This feature is currently under development.</p>
          </div>
      </div>
  );

  return (
    <div>
       {currentSection === 'main' && renderMain()}
       {currentSection === 'spare_part' && renderSpareParts()}
       {currentSection === 'pm' && renderPM()}
       {currentSection === 'connection' && renderPlaceholder('Connection List')}
    </div>
  );
};

export default HomePage;
