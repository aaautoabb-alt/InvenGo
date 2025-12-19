
import React, { useState } from 'react';
import DashboardButton from './DashboardButton';
import SheetDataViewer from './SheetDataViewer';
import CreateCustomerForm from './CreateCustomerForm';
import { Area, ViewType } from '../types';
import { ClipboardListIcon, WrenchScrewdriverIcon, DocumentPlusIcon } from './icons';

interface AreaPageProps {
  area: Area;
  onBack: () => void;
  onNavigate: (area: Area) => void;
}

const AreaPage: React.FC<AreaPageProps> = ({ area, onBack, onNavigate }) => {
    const [view, setView] = useState<ViewType>('dashboard');
    const [prevArea, setPrevArea] = useState<Area>(area);

    // Automatically switch views when Area changes to prevent invalid states
    if (area !== prevArea) {
        setPrevArea(area);
        
        // Switching TO E/WTP
        if (area === Area.EWTP) {
            if (view === 'stock') {
                setView('stock_abb');
            }
        } 
        // Switching FROM E/WTP (or between simple areas)
        else {
            if (view === 'stock_abb' || view === 'stock_supcon') {
                setView('stock');
            } else if (view === 'customer_form_supcon') {
                setView('customer_form');
            }
        }
    }

    const isEwtp = area === Area.EWTP;
    const otherAreas = Object.values(Area).filter(a => a !== area);

    const renderDashboard = () => {
        const createStockLabel = isEwtp ? "Create Stock (ABB)" : "Create Stock Entry";
        
        return (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-4 max-w-5xl mx-auto">
                {isEwtp ? (
                    <>
                        <DashboardButton icon={<ClipboardListIcon />} label="Stock (ABB)" onClick={() => setView('stock_abb')} />
                        <DashboardButton icon={<ClipboardListIcon />} label="Stock (SUPCON)" onClick={() => setView('stock_supcon')} />
                    </>
                ) : (
                    <DashboardButton icon={<ClipboardListIcon />} label="Stock & Status" onClick={() => setView('stock')} />
                )}
                <DashboardButton icon={<WrenchScrewdriverIcon />} label="Current Equipment" onClick={() => setView('equipment')} />
                <DashboardButton icon={<DocumentPlusIcon />} label={createStockLabel} onClick={() => setView('customer_form')} />
                {isEwtp && (
                    <DashboardButton icon={<DocumentPlusIcon />} label="Create Stock (SUPCON)" onClick={() => setView('customer_form_supcon')} />
                )}
            </div>
        );
    };

    const renderView = () => {
        switch (view) {
            case 'stock':
                return <SheetDataViewer title="Stock & Status" area={area} dataType="stock" />;
            case 'stock_abb':
                return <SheetDataViewer title="Stock & Status (ABB)" area={area} dataType="stock_abb" />;
            case 'stock_supcon':
                return <SheetDataViewer title="Stock & Status (SUPCON)" area={area} dataType="stock_supcon" />;
            case 'equipment':
                return <SheetDataViewer title="Current Equipment" area={area} dataType="equipment" />;
            case 'customer_form':
                const formTitle = area === Area.EWTP ? "Create Stock Entry (ABB)" : "Create Stock Entry";
                return (
                    <div className="mt-2">
                        <CreateCustomerForm area={area} formTitle={formTitle} formVariant={area === Area.EWTP ? 'abb' : undefined} />
                    </div>
                );
            case 'customer_form_supcon':
                return (
                    <div className="mt-2">
                        <CreateCustomerForm area={area} formTitle="Create Stock Entry (SUPCON)" formVariant="supcon" />
                    </div>
                );
            default:
                return renderDashboard();
        }
    };
    
    const isDashboardView = view === 'dashboard';

    return (
        <div className="animate-fadeIn">
            <div className="grid grid-cols-3 items-center mb-8">
                {/* Left: Back Button */}
                <div className="flex justify-start">
                    <button
                        onClick={isDashboardView ? onBack : () => setView('dashboard')}
                        className="bg-teal hover:bg-teal/80 text-cream font-bold py-2 px-4 sm:px-6 rounded-lg flex items-center transition-all duration-200 shadow-md border border-charcoal/20 text-sm sm:text-base"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                        Back
                    </button>
                </div>
                
                {/* Center: Title */}
                <div className="text-center">
                    <h2 className="text-2xl sm:text-4xl md:text-5xl font-bold text-pale-yellow tracking-tight">
                        {area === Area.EWTP ? 'E/WTP' : area}
                    </h2>
                </div>

                {/* Right: Area Switchers */}
                 <div className="flex justify-end gap-2">
                    {otherAreas.map(otherArea => (
                        <button
                            key={otherArea}
                            onClick={() => onNavigate(otherArea)}
                            className="bg-teal hover:bg-teal/80 text-cream font-bold py-1.5 px-3 sm:py-2 sm:px-4 rounded-lg border border-charcoal/10 transition-all duration-300 text-[10px] sm:text-xs md:text-sm uppercase tracking-wider shadow-sm"
                            title={`Switch to ${otherArea}`}
                        >
                            {otherArea === Area.EWTP ? 'E/WTP' : otherArea}
                        </button>
                    ))}
                </div>
            </div>
            
            <div className="mt-4">
                {renderView()}
            </div>
        </div>
    );
};

export default AreaPage;
