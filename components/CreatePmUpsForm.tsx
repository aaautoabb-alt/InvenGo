import React, { useState, useEffect } from 'react';
import { LoadingSpinner, SuccessIcon, ErrorIcon } from './icons';

interface CreatePmUpsFormProps {
  scriptUrl: string;
  onCancel: () => void;
  onSuccess?: () => void;
}

// --- CONFIGURATION ---
const FORM_FIELDS = [
  { id: 'col1', label: 'Work Order', type: 'number' },
  { id: 'col2', label: 'Date/Time', type: 'datetime-local' },
  { id: 'col3', label: 'Location', type: 'select' }, 
  { id: 'col4', label: 'Recorded By', type: 'text' },
  { id: 'col5', label: 'Charger Cubical Tagname', type: 'select' },
  { id: 'col6', label: 'Voltage(V)', type: 'number' },
  { id: 'col7', label: 'Current(A)', type: 'number' },
  { id: 'col8', label: 'AC Input Status', type: 'select' },
  { id: 'col9', label: 'Charger Mode Select Auto Status', type: 'select' },
  
  // End of Page 1 (9 items)

  { id: 'col10', label: 'Power Distribution Box Tagname', type: 'select' },
  { id: 'col11', label: 'Breaker name SW off', type: 'multi-select' },
  { id: 'col12', label: 'Main Breaker Status', type: 'select' },
  { id: 'col13', label: 'UPS Output Breaker Status', type: 'select' },
  { id: 'col14', label: 'Bypass Breaker Status', type: 'select' },
  { id: 'col15', label: 'UPS Service Q4 Breaker Status', type: 'select' },

  // End of Page 2 (6 items)

  { id: 'col16', label: 'UPS Tagname', type: 'text' },
  { id: 'col17', label: 'UPS Band', type: 'text' },
  { id: 'col18', label: 'UPS Model', type: 'text' },
  { id: 'col19', label: 'Serial Number', type: 'text' },
  { id: 'col20', label: 'Supply Equipment', type: 'select' },
  { id: 'col21', label: 'Input Voltage(L1)', type: 'number' },
  { id: 'col22', label: 'Input Voltage(L2)', type: 'number' },
  { id: 'col23', label: 'Input Voltage(L3)', type: 'number' },

  // End of Page 3 (8 items)

  { id: 'col24', label: 'Frequent(Hz)', type: 'number' },
  { id: 'col25', label: 'Output Voltage', type: 'number' },
  { id: 'col31', label: 'Bypass Voltage', type: 'number' }, // Added above Battery Voltage(+)
  { id: 'col26', label: 'Battery Voltage(+)', type: 'number' },
  { id: 'col32', label: 'Battery Charger(+)', type: 'number' }, // Added below Battery Voltage(+)
  { id: 'col27', label: 'Autonomy Time', type: 'duration' },
  { id: 'col28', label: 'Output Load(%)', type: 'number' },
  { id: 'col33', label: 'Output Current(A)', type: 'number' }, // Added below Output Load(%)
  { id: 'col34', label: 'Load PF', type: 'number' }, // Added below Output Load(%)
  { id: 'col35', label: 'Load CF', type: 'number' }, // Added below Output Load(%)
  { id: 'col29', label: 'Temp Backup (Celsius)', type: 'number' },
  { id: 'col30', label: 'Test Battery Health', type: 'select' },

  // End of Page 4 (12 items)
];

interface UpsData {
    location: string;
    tagname: string;
    powerBox: string;      // Column C
    upsTagname?: string;   // Column D
    upsBand?: string;      // Column E
    upsModel?: string;     // Column F
    serialNumber?: string; // Column G
}

const formatDateToCustomString = (isoString: string): string => {
  if (!isoString) return '';
  try {
    if (isoString.includes('T')) {
         const [datePart, timePart] = isoString.split('T');
         const parts = datePart.split('-');
         if (parts.length === 3) {
             const day = parts[2];
             const month = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][parseInt(parts[1], 10) - 1];
             const year = parts[0];
             return `${day}/${month}/${year} ${timePart}`;
         }
    }
    const parts = isoString.split('-');
    if (parts.length >= 3) {
         return `${parts[2]}/${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][parseInt(parts[1], 10) - 1]}/${parts[0]}`;
    }
    return isoString;
  } catch (error) {
    return isoString; 
  }
};

const CreatePmUpsForm: React.FC<CreatePmUpsFormProps> = ({ scriptUrl, onCancel, onSuccess }) => {
  const [formData, setFormData] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const currentDateTime = `${year}-${month}-${day}T${hours}:${minutes}`;

    FORM_FIELDS.forEach(field => {
      if (field.id === 'col2') {
          initial[field.id] = currentDateTime;
      } else {
          initial[field.id] = '';
      }
    });
    return initial;
  });

  const [currentStep, setCurrentStep] = useState(1);
  const [isBreakerDropdownOpen, setIsBreakerDropdownOpen] = useState(false);
  const [upsDataList, setUpsDataList] = useState<UpsData[]>([]);
  const [locationOptions, setLocationOptions] = useState<string[]>([]);
  const [tagnameOptions, setTagnameOptions] = useState<string[]>([]);
  const [powerBoxOptions, setPowerBoxOptions] = useState<string[]>([]);
  const [existingWorkOrders, setExistingWorkOrders] = useState<Set<string>>(new Set());
  const [workOrderError, setWorkOrderError] = useState<string>('');
  
  // Updated step counts: 9, 6, 8, 12 = 35 total fields
  const stepCounts = [9, 6, 8, 12];
  const totalSteps = stepCounts.length;

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [isConfirming, setIsConfirming] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const fetchUpsData = async () => {
        try {
            const url = new URL(scriptUrl);
            url.searchParams.append('action', 'getUpsData');
            const res = await fetch(url.toString(), { credentials: 'omit' });
            const json = await res.json();
            if (isMounted && json.success && Array.isArray(json.data)) {
                const cleanData = json.data.map((item: any) => {
                    const normalizeStr = (k: string) => k.toLowerCase().replace(/[^a-z0-9]/g, '');
                    const getVal = (candidates: string[]) => {
                        const itemKeys = Object.keys(item);
                        for (const candidate of candidates) {
                            if (item[candidate] !== undefined && item[candidate] !== null) return String(item[candidate]);
                            const normalizedCandidate = normalizeStr(candidate);
                            const foundKey = itemKeys.find(k => normalizeStr(k) === normalizedCandidate);
                            if (foundKey && item[foundKey] !== undefined && item[foundKey] !== null) return String(item[foundKey]);
                        }
                        return '';
                    };
                    return {
                        location: getVal(['Location', 'Area']),
                        tagname: getVal(['Charger Cubical Tagname', 'ChargerCubicalTagname', 'Tagname', 'Charger', 'Cubical']),
                        powerBox: getVal(['Power Distribution Box Tagname', 'PowerDistributionBoxTagname', 'Power Distribution Box', 'PDS Tagname', 'Power Distribution', 'PDS', 'Power Box', 'Distribution Box']),
                        upsTagname: getVal(['UPS Tagname', 'UPS Tag Name', 'UPS Name', 'UPS']),
                        upsBand: getVal(['UPS Band', 'UPSBrand', 'Band', 'Brand']),
                        upsModel: getVal(['UPS Model', 'UPSModel', 'Model']),
                        serialNumber: getVal(['Serial Number', 'Serial No', 'Serial No.', 'S/N', 'Serial'])
                    };
                }).filter((item: UpsData) => item.location && item.location.trim().toLowerCase() !== 'location');
                setUpsDataList(cleanData);
                const uniqueLocations = Array.from(new Set(cleanData.map((item: UpsData) => item.location))).filter(Boolean) as string[];
                setLocationOptions(uniqueLocations);
            }
        } catch (error) { console.error("Failed to fetch UPS data", error); }
    };

    const fetchExistingWorkOrders = async () => {
        try {
            const url = new URL(scriptUrl);
            url.searchParams.append('action', 'getData');
            url.searchParams.append('type', 'pm_ups');
            url.searchParams.append('area', 'Pulp 2');
            url.searchParams.append('_t', Date.now().toString());
            const res = await fetch(url.toString(), { credentials: 'omit' });
            const json = await res.json();
            if (isMounted && json.success && Array.isArray(json.data) && json.data.length > 0) {
                const headers = json.data[0].map((h: any) => String(h).toLowerCase().trim());
                const woIndex = headers.findIndex((h: string) => h.includes('work') && h.includes('order'));
                if (woIndex !== -1) {
                    const existing = new Set<string>();
                    for (let i = 1; i < json.data.length; i++) {
                        if (json.data[i][woIndex]) existing.add(String(json.data[i][woIndex]).trim());
                    }
                    setExistingWorkOrders(existing);
                }
            }
        } catch (err) { console.error("Failed to fetch existing Work Orders", err); }
    };
    fetchUpsData();
    fetchExistingWorkOrders();
    return () => { isMounted = false; };
  }, [scriptUrl]);

  useEffect(() => {
    const selectedLocation = formData['col3'];
    if (selectedLocation) {
        const filteredData = upsDataList.filter(item => item.location === selectedLocation);
        setTagnameOptions([...new Set(filteredData.map(item => item.tagname).filter(Boolean))]);
        const uniqueBoxes = [...new Set(filteredData.map(item => item.powerBox))].filter(Boolean) as string[];
        uniqueBoxes.sort((a, b) => {
             const numA = parseInt(a.replace(/\D/g, ''), 10);
             const numB = parseInt(b.replace(/\D/g, ''), 10);
             if (!isNaN(numA) && !isNaN(numB) && numA !== numB) return numA - numB;
             return a.localeCompare(b);
        });
        setPowerBoxOptions(uniqueBoxes);
    } else { setTagnameOptions([]); setPowerBoxOptions([]); }
  }, [formData['col3'], upsDataList]);

  useEffect(() => {
    const selectedPowerBox = formData['col10'];
    const selectedLocation = formData['col3'];
    const cleanStr = (str: string) => String(str || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    if (selectedPowerBox && upsDataList.length > 0) {
        const bestMatch = upsDataList.sort((a, b) => {
             const aBoxMatch = cleanStr(a.powerBox) === cleanStr(selectedPowerBox) ? 1 : 0;
             const bBoxMatch = cleanStr(b.powerBox) === cleanStr(selectedPowerBox) ? 1 : 0;
             if (aBoxMatch !== bBoxMatch) return bBoxMatch - aBoxMatch;
             const aLocMatch = cleanStr(a.location) === cleanStr(selectedLocation) ? 1 : 0;
             const bLocMatch = cleanStr(b.location) === cleanStr(selectedLocation) ? 1 : 0;
             if (aLocMatch !== bLocMatch) return bLocMatch - aLocMatch;
             return ((b.upsTagname || '').length + (b.upsBand || '').length) - ((a.upsTagname || '').length + (a.upsBand || '').length);
        })[0];
        if (bestMatch && cleanStr(bestMatch.powerBox) === cleanStr(selectedPowerBox)) {
             setFormData(prev => ({
                ...prev,
                col16: bestMatch.upsTagname || '', col17: bestMatch.upsBand || '',
                col18: bestMatch.upsModel || '', col19: bestMatch.serialNumber || ''
            }));
        }
    } else if (selectedPowerBox === '') {
        setFormData(prev => ({ ...prev, col16: '', col17: '', col18: '', col19: '' }));
    }
  }, [formData['col10'], formData['col3'], upsDataList]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    if (name === 'col1') {
        const trimmed = value.trim();
        if (existingWorkOrders.has(trimmed)) setWorkOrderError(`Work Order "${trimmed}" already exists.`);
        else setWorkOrderError('');
    }
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleBreakerSelection = (option: string) => {
    let current = formData['col11'] ? formData['col11'].split(',').map(s => s.trim()).filter(Boolean) : [];
    if (option === 'None') current = current.includes('None') ? [] : ['None'];
    else {
        current = current.filter(c => c !== 'None');
        if (current.includes(option)) current = current.filter(c => c !== option);
        else current.push(option);
    }
    current.sort((a, b) => {
         if (a === 'None') return -1;
         if (b === 'None') return 1;
         return parseInt(a) - parseInt(b);
    });
    setFormData(prev => ({ ...prev, col11: current.join(',') }));
  };

  const handleNext = () => { if (currentStep === 1 && workOrderError) return; if (currentStep < totalSteps) { setCurrentStep(prev => prev + 1); window.scrollTo(0, 0); } };
  const handleBack = () => { if (currentStep > 1) setCurrentStep(prev => prev - 1); else onCancel(); };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (currentStep < totalSteps) { handleNext(); return; }
    if (!isConfirming) { setIsConfirming(true); window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }); return; }
    if (isSubmitting) return;
    setIsSubmitting(true);
    setSubmitStatus('idle');
    setErrorMessage('');
    try {
      const formBody = new FormData();
      formBody.append('action', 'createPmUpsEntry');
      Object.entries(formData).forEach(([key, value]) => {
         if (typeof value === 'string' && (/^\d{4}-\d{2}-\d{2}$/.test(value) || /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value))) {
             formBody.append(key, formatDateToCustomString(value));
         } else { formBody.append(key, value as string); }
      });
      const res = await fetch(scriptUrl, { method: 'POST', credentials: 'omit', body: formBody });
      const result = await res.json();
      if (result.success) {
        setSubmitStatus('success');
        const resetData: Record<string, string> = {};
        const now = new Date();
        const currentDT = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}T${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
        FORM_FIELDS.forEach(f => { resetData[f.id] = f.id === 'col2' ? currentDT : ''; });
        setFormData(resetData);
        setIsConfirming(false);
        setWorkOrderError('');
        if (onSuccess) onSuccess();
        setTimeout(() => setSubmitStatus('idle'), 5000);
        setCurrentStep(1); 
      } else { throw new Error(result.error || 'Unknown error from server'); }
    } catch (err: any) { setSubmitStatus('error'); setErrorMessage(err.message || 'Failed to submit form'); } finally { setIsSubmitting(false); }
  };

  const renderFields = () => {
    let startIndex = 0;
    for (let i = 0; i < currentStep - 1; i++) startIndex += stepCounts[i];
    const currentFields = FORM_FIELDS.slice(startIndex, startIndex + stepCounts[currentStep - 1]);

    const isNotVictron = formData['col17']?.trim().toUpperCase() !== 'VICTRON';
    const isChargerNone = formData['col5']?.trim().toUpperCase() === 'NONE';

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 animate-fadeIn">
            {currentFields.map((field) => {
                if (formData['col20'] === '1 IN 1 OUT' && (field.id === 'col22' || field.id === 'col23')) return null;
                
                // Hide specific fields if band is not VICTRON
                if (isNotVictron && (field.id === 'col33' || field.id === 'col34' || field.id === 'col35')) return null;

                // Hide charger-related fields if Charger Cubical Tagname is NONE
                if (isChargerNone && ['col6', 'col7', 'col8', 'col9'].includes(field.id)) return null;

                if (field.type === 'duration') {
                    const currentValue = formData[field.id] || '00:00:00';
                    const parts = currentValue.split(':');
                    const hh = parts[0] || '00', mm = parts[1] || '00', ss = parts[2] || '00';
                    const handleDurationChange = (type: 'hh' | 'mm' | 'ss', val: string) => {
                        let num = Math.max(0, parseInt(val || '0', 10));
                        if (type === 'mm' || type === 'ss') num = Math.min(59, num);
                        const strVal = num.toString().padStart(2, '0');
                        setFormData(prev => {
                            const p = (prev[field.id] || '00:00:00').split(':');
                            if (type === 'hh') p[0] = strVal; if (type === 'mm') p[1] = strVal; if (type === 'ss') p[2] = strVal;
                            return { ...prev, [field.id]: p.join(':') };
                        });
                    };
                    return (
                        <div key={field.id}>
                            <label className="block text-sm font-medium text-cream/90 mb-1">{field.label}</label>
                            <div className="flex items-end space-x-2">
                                <div className="flex-1"><label className="text-[10px] text-cream/60 text-center block mb-0.5">Hr</label><input type="number" min="0" value={parseInt(hh)} onChange={(e) => handleDurationChange('hh', e.target.value)} className="w-full px-2 py-2 border border-charcoal rounded-md bg-charcoal/50 text-cream text-center focus:outline-none focus:ring-2 focus:ring-pale-yellow text-sm" /></div>
                                <span className="text-cream font-bold pb-2">:</span>
                                <div className="flex-1"><label className="text-[10px] text-cream/60 text-center block mb-0.5">Min</label><input type="number" min="0" max="59" value={parseInt(mm)} onChange={(e) => handleDurationChange('mm', e.target.value)} className="w-full px-2 py-2 border border-charcoal rounded-md bg-charcoal/50 text-cream text-center focus:outline-none focus:ring-2 focus:ring-pale-yellow text-sm" /></div>
                                <span className="text-cream font-bold pb-2">:</span>
                                <div className="flex-1"><label className="text-[10px] text-cream/60 text-center block mb-0.5">Sec</label><input type="number" min="0" max="59" value={parseInt(ss)} onChange={(e) => handleDurationChange('ss', e.target.value)} className="w-full px-2 py-2 border border-charcoal rounded-md bg-charcoal/50 text-cream text-center focus:outline-none focus:ring-2 focus:ring-pale-yellow text-sm" /></div>
                            </div>
                        </div>
                    );
                }

                const isWorkOrderField = field.id === 'col1';
                const hasError = isWorkOrderField && !!workOrderError;
                const commonClasses = `w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 text-sm placeholder-cream/50 transition-all ${hasError ? 'border-red-500 ring-1 ring-red-500 bg-red-900/20' : 'border-charcoal focus:ring-pale-yellow bg-charcoal/50 text-cream'}`;

                return (
                <div key={field.id}>
                    <label className="block text-sm font-medium text-cream/90 mb-1">{field.label}{hasError && <span className="text-red-400 ml-2 text-xs font-normal">(Duplicate)</span>}</label>
                    {field.id === 'col3' ? (
                        <select name={field.id} value={formData[field.id]} onChange={handleChange} className={commonClasses}><option value="">Select Location</option>{locationOptions.map((opt, idx) => (<option key={`${opt}-${idx}`} value={opt}>{opt}</option>))}</select>
                    ) : field.id === 'col5' ? (
                        <select name={field.id} value={formData[field.id]} onChange={handleChange} disabled={!formData['col3'] || tagnameOptions.length === 0} className={`${commonClasses} disabled:opacity-50`}><option value="">{formData['col3'] ? (tagnameOptions.length === 0 ? "No Tagnames found" : "Select Tagname") : "Select Location First"}</option>{tagnameOptions.map((opt, idx) => (<option key={`${opt}-${idx}`} value={opt}>{opt}</option>))}</select>
                    ) : field.id === 'col10' ? (
                         <select name={field.id} value={formData[field.id]} onChange={handleChange} disabled={!formData['col3'] || powerBoxOptions.length === 0} className={`${commonClasses} disabled:opacity-50`}><option value="">{formData['col3'] ? (powerBoxOptions.length === 0 ? "No Power Boxes found" : "Select Power Box") : "Select Location First"}</option>{powerBoxOptions.map((opt, idx) => (<option key={`${opt}-${idx}`} value={opt}>{opt}</option>))}</select>
                    ) : field.type === 'multi-select' ? (
                        <div className="relative">
                            <div onClick={() => setIsBreakerDropdownOpen(!isBreakerDropdownOpen)} className={`${commonClasses} cursor-pointer flex justify-between items-center min-h-[42px]`}><span className={!formData[field.id] ? 'text-cream/50' : ''}>{formData[field.id] ? formData[field.id].split(',').join(', ') : 'Select Breakers'}</span><svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 transition-transform ${isBreakerDropdownOpen ? 'rotate-180' : ''}`} viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" /></svg></div>
                            {isBreakerDropdownOpen && (<div className="absolute z-50 mt-1 w-full bg-charcoal border border-teal/50 rounded-md shadow-xl p-3"><div className="grid grid-cols-4 gap-2 mb-2">{['None', ...Array.from({length: 20}, (_, i) => String(i + 1))].map(opt => { const sel = formData[field.id]?.split(',').map(s=>s.trim()).includes(opt); return (<button key={opt} type="button" onClick={() => handleBreakerSelection(opt)} className={`px-1 py-2 text-xs font-bold rounded border transition-colors ${sel ? 'bg-pale-yellow text-charcoal border-pale-yellow' : 'bg-charcoal/80 text-cream border-gray-600 hover:bg-teal/50'}`}>{opt}</button>) })}</div><div className="text-right"><button type="button" onClick={() => setIsBreakerDropdownOpen(false)} className="text-xs text-pale-yellow hover:text-white underline">Done</button></div></div>)}
                        </div>
                    ) : ['col8', 'col9', 'col30', 'col12', 'col13', 'col14', 'col15', 'col20'].includes(field.id) ? (
                        <div className="flex gap-2">
                            {(field.id === 'col30' ? ['YES', 'NO'] : (field.id === 'col20' ? ['3 IN 1 OUT', '1 IN 1 OUT'] : (['col12', 'col13', 'col14', 'col15'].includes(field.id) ? ['ON', 'OFF', 'NONE'] : ['ON', 'OFF']))).map(opt => (
                                <button key={opt} type="button" onClick={() => setFormData(prev => ({ ...prev, [field.id]: opt }))} className={`flex-1 py-2 px-1 rounded-md text-[10px] sm:text-xs font-bold border transition-all ${formData[field.id] === opt ? 'bg-pale-yellow text-charcoal border-pale-yellow shadow-md transform scale-105' : 'bg-charcoal/50 text-cream/70 border-charcoal hover:bg-charcoal/80'}`}>{opt === 'NONE' ? 'N/A' : opt}</button>
                            ))}
                        </div>
                    ) : (
                        <div className="relative">
                            <input type={field.type} name={field.id} value={formData[field.id]} onChange={handleChange} step={field.type === 'number' ? "any" : undefined} readOnly={['col16', 'col17', 'col18', 'col19'].includes(field.id)} className={`${commonClasses} ${['col16', 'col17', 'col18', 'col19'].includes(field.id) ? 'bg-charcoal/70 text-pale-yellow cursor-not-allowed opacity-80' : ''}`} />
                            {hasError && <p className="text-red-400 text-xs mt-1 absolute -bottom-5 left-0 w-full truncate">{workOrderError}</p>}
                        </div>
                    )}
                </div>
            )})}
        </div>
    );
  };

  return (
    <div className="bg-teal p-6 rounded-lg shadow-xl border border-charcoal/20 flex flex-col min-h-[500px]">
      <div className="mb-6">
          <div className="flex justify-between items-center mb-4"><h3 className="text-2xl font-semibold text-pale-yellow">Create PM UPS</h3><span className="text-sm text-cream/60">Page {currentStep} of {totalSteps}</span></div>
          <div className="w-full bg-charcoal rounded-full h-2.5"><div className="bg-pale-yellow h-2.5 rounded-full transition-all duration-300 ease-in-out" style={{ width: `${(currentStep / totalSteps) * 100}%` }}></div></div>
      </div>
      <form onSubmit={handleSubmit} className="flex-1 flex flex-col">
        <div className="flex-1"><h4 className="text-lg font-semibold text-pale-yellow mb-4 border-b border-charcoal/50 pb-2">{currentStep === 1 ? "General Info & Charger Status" : currentStep === 2 ? "Breaker Status" : currentStep === 3 ? "UPS Specifications & Input" : "Output, Battery & Environment"}</h4>{renderFields()}</div>
        <div className="pt-6 mt-4 border-t border-charcoal/30">
          {!isConfirming ? (
             <div className="flex gap-3"><button type="button" onClick={handleBack} className="flex-1 py-3 px-4 border border-charcoal rounded-md text-cream hover:bg-charcoal/30 transition-colors">{currentStep === 1 ? 'Cancel' : 'Back'}</button>
                <button type="button" onClick={currentStep < totalSteps ? handleNext : undefined} disabled={!!workOrderError && currentStep === 1} className={`flex-1 py-3 px-4 rounded-md shadow-sm font-medium text-charcoal transition-colors ${currentStep < totalSteps ? (!!workOrderError && currentStep === 1 ? 'bg-pale-yellow/50 cursor-not-allowed opacity-70' : 'bg-pale-yellow hover:opacity-90') : 'hidden'}`}>Next</button>
                {currentStep === totalSteps && <button type="submit" disabled={isSubmitting} className="flex-1 py-3 px-4 rounded-md shadow-sm font-medium text-charcoal bg-pale-yellow hover:opacity-90 disabled:opacity-50 transition-colors">Save Record</button>}
             </div>
          ) : (
             <div className="animate-fadeIn bg-charcoal/40 p-4 rounded-lg border border-pale-yellow/30"><div className="flex gap-3"><button type="button" onClick={() => setIsConfirming(false)} className="flex-1 py-3 px-4 border border-charcoal rounded-md text-cream hover:bg-charcoal/30 transition-colors">Cancel</button><button type="submit" disabled={isSubmitting} className="flex-1 flex justify-center items-center py-3 px-4 rounded-md shadow-sm font-medium text-charcoal bg-pale-yellow hover:opacity-90 disabled:opacity-50 transition-colors">{isSubmitting ? <LoadingSpinner size="h-5 w-5" /> : 'Save'}</button></div></div>
          )}
        </div>
      </form>
      {submitStatus === 'success' && <div className="mt-4 flex items-center p-3 bg-pale-yellow/10 border border-pale-yellow text-pale-yellow rounded-lg animate-fadeIn"><SuccessIcon className="h-5 w-5 mr-2" /><span>Record saved successfully!</span></div>}
      {submitStatus === 'error' && <div className="mt-4 flex items-center p-3 bg-red-500/10 border border-red-500 text-red-300 rounded-lg animate-fadeIn"><ErrorIcon className="h-5 w-5 mr-2" /><span>{errorMessage}</span></div>}
    </div>
  );
};

export default CreatePmUpsForm;
