
import React from 'react';

interface DashboardButtonProps {
  icon: React.ReactElement;
  label: string;
  onClick?: () => void;
}

const DashboardButton: React.FC<DashboardButtonProps> = ({ icon, label, onClick }) => {
  return (
    <button
      onClick={onClick}
      className="bg-teal hover:opacity-90 text-cream font-bold py-5 px-4 rounded-lg shadow-lg transform hover:-translate-y-1 transition-all duration-300 ease-in-out w-full text-center flex flex-col items-center justify-center h-full min-h-[120px]"
    >
      <div className="mb-2">
        {icon}
      </div>
      <span className="text-sm tracking-wide leading-snug">{label}</span>
    </button>
  );
};

export default DashboardButton;
