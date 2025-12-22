
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Area } from '../types';
import { LoadingSpinner, ErrorIcon, SearchIcon, RefreshIcon } from './icons';

interface SheetDataViewerProps {
    title: string;
    area: Area;
    dataType: 'stock' | 'stock_abb' | 'stock_supcon' | 'equipment' | 'pm_ups' | 'pm_ac450';
    customScriptUrl?: string;
}

const DEFAULT_GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbx03kVQ0fRNdbIeE0e9hfhiWAIj4F2iPT25B06WVoZwSZLl60-1ef8ypap3FST8L_F4/exec';

// Helper to parse custom date formats used in PM sheets: "DD/Mon/YYYY HH:mm", "DD/MM/YYYY" or ISO strings
const parseCustomDate = (dateStr: string): number => {
    if (!dateStr || typeof dateStr !== 'string') return 0;
    try {
        // Handle ISO string format (e.g., 2025-11-26T17:00:00.000Z)
        if (dateStr.includes('T')) {
            const d = new Date(dateStr);
            return isNaN(d.getTime()) ? 0 : d.getTime();
        }

        const dateTimeParts = dateStr.split(' ');
        const datePart = dateTimeParts[0];
        const timePart = dateTimeParts[1] || '00:00';
        
        const dateParts = datePart.split('/');
        if (dateParts.length !== 3) {
            const d = new Date(dateStr);
            return isNaN(d.getTime()) ? 0 : d.getTime();
        }

        const day = parseInt(dateParts[0], 10);
        const monStr = dateParts[1];
        const year = parseInt(dateParts[2], 10);

        const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        let month = monthNames.findIndex(m => m.toLowerCase() === monStr.toLowerCase());
        
        // Handle DD/MM/YYYY if Mon part is numeric
        if (month === -1) {
            month = parseInt(monStr, 10) - 1;
        }

        const [hours, minutes] = timePart.split(':').map(p => parseInt(p || '0', 10));
        
        const d = new Date(year, month, day, hours || 0, minutes || 0);
        return isNaN(d.getTime()) ? 0 : d.getTime();
    } catch (e) {
        return 0;
    }
};

/**
 * ตรวจสอบว่าเป็นรูปภาพหรือไม่ (รองรับทั้ง Base64 และ URL จาก Google Drive)
 */
const checkIfImage = (val: any): boolean => {
    const str = String(val || '').trim();
    if (str.startsWith('data:image')) return true;
    if (str.startsWith('http') && (str.includes('drive.google.com') || str.match(/\.(jpeg|jpg|gif|png|webp)$/i))) return true;
    return false;
};

// Helper to format value for display, specifically stripping time and handling ISO strings
const formatDisplayValue = (val: any, header: string): string => {
    const strVal = String(val || '').trim();
    if (!strVal) return '';
    
    // หากเป็นลิงก์รูปภาพ ไม่ต้อง format
    if (checkIfImage(strVal)) return strVal;
    
    const lowerHeader = header.toLowerCase();
    if (lowerHeader === 'date' || lowerHeader === 'วันที่') {
        // Handle ISO format (e.g., 2025-11-26T17:00:00.000Z)
        if (strVal.includes('T')) {
            const datePart = strVal.split('T')[0]; // "2025-11-26"
            const parts = datePart.split('-');
            if (parts.length === 3) {
                // Convert YYYY-MM-DD to DD/MM/YYYY for consistency
                return `${parts[2]}/${parts[1]}/${parts[0]}`;
            }
            return datePart;
        }
        // Handle space separated like "15/05/2024 14:30"
        return strVal.split(' ')[0];
    }
    return strVal;
};

const SheetDataViewer: React.FC<SheetDataViewerProps> = ({ title, area, dataType, customScriptUrl }) => {
    const [data, setData] = useState<string[][] | null>(null);
    const [loading, setLoading] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [selectedType, setSelectedType] = useState<string>('All');
    const [selectedAreaFilter, setSelectedAreaFilter] = useState<string>('All');
    const [selectedCabinet, setSelectedCabinet] = useState<string>('All');
    const [searchTerm, setSearchTerm] = useState<string>('');
    const [showSearch, setShowSearch] = useState(false);
    const [previewImage, setPreviewImage] = useState<{ url: string, title: string } | null>(null);
    const [viewingCabinetRow, setViewingCabinetRow] = useState<string[] | null>(null);
    const [viewingPMRow, setViewingPMRow] = useState<string[] | null>(null);
    
    const isMountedRef = useRef(true);
    const searchInputRef = useRef<HTMLInputElement>(null);

    const isPMView = useMemo(() => dataType === 'pm_ups' || dataType === 'pm_ac450', [dataType]);
    const isStockView = useMemo(() => dataType.includes('stock'), [dataType]);
    const isEquipmentView = useMemo(() => dataType === 'equipment', [dataType]);
    const headerRowCount = useMemo(() => (isPMView ? 1 : (isStockView ? 1 : 4)), [isPMView, isStockView, dataType]);

    useEffect(() => { isMountedRef.current = true; return () => { isMountedRef.current = false; }; }, []);
    
    const fetchData = useCallback((isInitialLoad: boolean) => {
        if (isInitialLoad) { setLoading(true); setError(null); } else { setIsRefreshing(true); }
        const targetUrl = customScriptUrl || DEFAULT_GOOGLE_SCRIPT_URL;
        const url = new URL(targetUrl);
        url.searchParams.append('action', 'getData');
        url.searchParams.append('area', area);
        url.searchParams.append('type', dataType);
        url.searchParams.append('_t', new Date().getTime().toString());

        fetch(url.toString(), { credentials: 'omit' })
            .then(res => res.json())
            .then(result => {
                if (!isMountedRef.current) return;
                if (result.success && Array.isArray(result.data)) { 
                    setData(result.data); 
                    if (isInitialLoad) setError(null); 
                }
                else throw new Error(result.error || 'Invalid data');
            })
            .catch(err => { if (isMountedRef.current && isInitialLoad) setError(err.message); })
            .finally(() => { if (isMountedRef.current) { if (isInitialLoad) setLoading(false); setIsRefreshing(false); } });
    }, [area, dataType, customScriptUrl]);
    
    useEffect(() => {
        fetchData(true);
        setSelectedType('All');
        setSelectedAreaFilter('All');
        setSelectedCabinet('All');
        setSearchTerm('');
        setShowSearch(false);
        setViewingCabinetRow(null);
        setViewingPMRow(null);
        
        const intervalId = setInterval(() => fetchData(false), 60000);
        return () => clearInterval(intervalId);
    }, [fetchData]);

    const processedData = useMemo(() => {
        if (isPMView && data && data.length > 0) {
            const headers = data[0];
            const body = data.slice(1);
            
            // Robust sorting for PM data by the date in column index 1
            body.sort((a, b) => {
                const timeA = parseCustomDate(String(a[1] || ''));
                const timeB = parseCustomDate(String(b[1] || ''));
                
                // Sort descending (latest first)
                return timeB - timeA;
            });
            return [headers, ...body];
        }
        return data; 
    }, [data, isPMView]);

    const { areaIdx, cabIdx } = useMemo(() => {
        if (!isEquipmentView || !processedData || processedData.length === 0) return { areaIdx: 0, cabIdx: 1 };
        const h = processedData[0].map(v => String(v).toLowerCase().trim());
        const a = h.indexOf('area');
        const c = h.indexOf('cabinet');
        return { areaIdx: a !== -1 ? a : 0, cabIdx: c !== -1 ? c : 1 };
    }, [processedData, isEquipmentView]);

    const { types, typeColumnIndex } = useMemo(() => {
        if (!isStockView || !processedData || processedData.length <= headerRowCount) return { types: [], typeColumnIndex: -1 };
        const typeIdx = processedData[0].findIndex(h => String(h).toLowerCase().trim() === 'type');
        if (typeIdx === -1) return { types: [], typeColumnIndex: -1 };
        const unique = new Set<string>();
        for (let i = headerRowCount; i < processedData.length; i++) {
            const val = processedData[i][typeIdx] ? String(processedData[i][typeIdx]).trim() : '';
            if (val && val !== '-' && val !== '0') unique.add(val);
        }
        return { types: ['All', ...Array.from(unique).sort()], typeColumnIndex: typeIdx };
    }, [processedData, isStockView, headerRowCount]);

    const { areas, cabinets } = useMemo(() => {
        if (!isEquipmentView || !processedData || processedData.length <= headerRowCount) return { areas: [], cabinets: [] };
        const uniqueAreas = new Set<string>();
        const uniqueCabinets = new Set<string>();
        for (let i = headerRowCount; i < processedData.length; i++) {
            const row = processedData[i];
            if (row[areaIdx]) uniqueAreas.add(String(row[areaIdx]));
            if (selectedAreaFilter === 'All' || row[areaIdx] === selectedAreaFilter) {
                if (row[cabIdx]) uniqueCabinets.add(String(row[cabIdx]));
            }
        }
        return { areas: ['All', ...Array.from(uniqueAreas).sort()], cabinets: ['All', ...Array.from(uniqueCabinets).sort()] };
    }, [processedData, isEquipmentView, selectedAreaFilter, areaIdx, cabIdx, headerRowCount]);

    const filteredBodyRows = useMemo(() => {
        let rows = processedData?.slice(headerRowCount) || [];
        
        if (isStockView && typeColumnIndex !== -1) {
            rows = rows.filter(r => {
                const val = r[typeColumnIndex] ? String(r[typeColumnIndex]).trim() : '';
                return val !== '' && val !== '-' && val !== '0';
            });
            if (selectedType !== 'All') {
                rows = rows.filter(r => String(r[typeColumnIndex]).trim() === selectedType);
            }
        }
        
        if (isEquipmentView) {
            if (selectedAreaFilter !== 'All') rows = rows.filter(r => r[areaIdx] === selectedAreaFilter);
            if (selectedCabinet !== 'All') rows = rows.filter(r => r[cabIdx] === selectedCabinet);
        }
        
        if (searchTerm) {
            const term = searchTerm.toLowerCase();
            rows = rows.filter(r => r.some(c => c && String(c).toLowerCase().includes(term)));
        }
        return rows;
    }, [processedData, searchTerm, selectedType, selectedAreaFilter, selectedCabinet, headerRowCount, isStockView, isEquipmentView, typeColumnIndex, areaIdx, cabIdx]);

    const renderCabinetDetails = () => {
        if (!viewingCabinetRow || !processedData) return null;
        const row = viewingCabinetRow;
        const h2 = processedData[1]; 
        const h3 = processedData[2]; 
        const h4 = processedData[3];

        const getCategory = (idx: number) => {
            if (idx >= 2 && idx <= 18) return 'Control System Accessory';
            if (idx >= 20 && idx <= 28) return 'I/O Card';
            if (idx >= 30 && idx <= 47) return 'Terminal Card';
            if (idx >= 49 && idx <= 61) return 'Power Supply';
            if (idx >= 63 && idx <= 71) return 'Communications Card';
            if (idx >= 72 && idx <= 175) return 'Other';
            if (idx >= 177 && idx <= 194) return 'SUPCON';
            if (idx >= 196 && idx <= 222) return 'PC SERVERS';
            return null;
        };

        const groups: Record<string, { name: string, value: string }[]> = {};
        for (let i = 2; i < row.length; i++) {
            const val = String(row[i] || '').trim();
            if (val === '' || val === '-' || val === '0') continue;
            const cat = getCategory(i);
            if (!cat) continue;
            if (!groups[cat]) groups[cat] = [];
            const nameParts = [];
            if (h2 && h2[i] && String(h2[i]).trim() !== '-') nameParts.push(String(h2[i]).trim());
            if (h3 && h3[i] && String(h3[i]).trim() !== '-') nameParts.push(String(h3[i]).trim());
            if (h4 && h4[i] && String(h4[i]).trim() !== '-') nameParts.push(String(h4[i]).trim());
            const name = nameParts.join(' ').trim();
            groups[cat].push({ name: name || `Col ${i+1}`, value: val });
        }

        const order = ['Control System Accessory', 'I/O Card', 'Terminal Card', 'Power Supply', 'Communications Card', 'SUPCON', 'PC SERVERS', 'Other'];

        return (
            <div className="animate-fadeIn space-y-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-pale-yellow/20 pb-4">
                    <div>
                        <h4 className="text-xl font-black text-pale-yellow uppercase tracking-tight">Cabinet: {row[cabIdx]}</h4>
                        <p className="text-cream/60 text-xs font-bold">Area: {row[areaIdx]}</p>
                    </div>
                    <button onClick={() => setViewingCabinetRow(null)} className="bg-charcoal/50 hover:bg-charcoal text-cream px-6 py-2 rounded-full border border-pale-yellow/30 transition-all font-bold text-sm flex items-center gap-2 group">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 transform group-hover:-translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
                        BACK TO LIST
                    </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pb-12">
                    {order.map(cat => {
                        const items = groups[cat];
                        if (!items || items.length === 0) return null;
                        return (
                            <div key={cat} className="bg-charcoal/40 rounded-xl border border-white/10 overflow-hidden shadow-lg flex flex-col hover:border-pale-yellow/40 transition-colors">
                                <div className="bg-charcoal/80 px-4 py-3 border-b border-white/10 flex justify-between items-center">
                                    <h5 className="text-pale-yellow text-[10px] font-black uppercase tracking-widest">{cat}</h5>
                                    <span className="text-[10px] text-cream/40">{items.length} units</span>
                                </div>
                                <div className="p-4 flex-1 space-y-2.5">
                                    {items.map((item, idx) => (
                                        <div key={idx} className="flex justify-between items-start gap-4 group/item">
                                            <span className="text-cream/80 text-[11px] leading-tight group-hover/item:text-cream">{item.name}</span>
                                            <span className="bg-pale-yellow text-charcoal px-2 py-0.5 rounded shadow-sm font-black text-[10px] min-w-[28px] text-center shrink-0">{item.value}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        );
    };

    const renderPMDetails = () => {
        if (!viewingPMRow || !processedData) return null;
        const headers = processedData[0];
        const row = viewingPMRow;

        return (
            <div className="animate-fadeIn space-y-6 pb-12">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-pale-yellow/20 pb-4">
                    <div>
                        <h4 className="text-xl font-black text-pale-yellow uppercase tracking-tight">Record Details</h4>
                        <p className="text-cream/60 text-xs font-bold">{headers[1] || 'Date'}: {formatDisplayValue(row[1], headers[1] || 'Date') || 'N/A'}</p>
                    </div>
                    <button onClick={() => setViewingPMRow(null)} className="bg-charcoal/50 hover:bg-charcoal text-cream px-6 py-2 rounded-full border border-pale-yellow/30 transition-all font-bold text-sm flex items-center gap-2 group">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 transform group-hover:-translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
                        BACK TO LIST
                    </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {headers.map((header, idx) => {
                        const rawVal = row[idx];
                        const val = String(rawVal || '').trim();
                        if (val === '') return null;

                        const isImage = checkIfImage(val);
                        const displayVal = isImage ? val : formatDisplayValue(val, header);

                        return (
                            <div key={idx} className="bg-charcoal/30 rounded-lg p-4 border border-white/5 flex flex-col gap-1 hover:border-pale-yellow/20 transition-colors shadow-sm">
                                <span className="text-[10px] font-black text-pale-yellow/70 uppercase tracking-widest">{header}</span>
                                {isImage ? (
                                    <div className="mt-2 rounded-lg overflow-hidden border border-white/10 max-w-sm">
                                        <img 
                                            src={val} 
                                            alt={header} 
                                            className="w-full h-auto cursor-pointer hover:scale-[1.02] transition-transform duration-300"
                                            onClick={() => setPreviewImage({ url: val, title: header })}
                                        />
                                    </div>
                                ) : (
                                    <span className="text-cream font-medium text-sm break-words leading-relaxed">{displayVal}</span>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
        );
    };

    if (loading) return <div className="flex flex-col items-center justify-center p-12 bg-teal rounded-lg"><LoadingSpinner /><p className="mt-4 text-cream/70">Loading Inventory Data...</p></div>;
    if (error) return <div className="flex flex-col items-center justify-center p-8 bg-red-500/10 border border-red-500 text-red-300 rounded-lg"><ErrorIcon /><h3 className="text-xl font-semibold mt-4">Load Failed</h3><p>{error}</p></div>;

    return (
        <div className="bg-teal/80 p-4 sm:p-8 rounded-xl shadow-2xl border border-charcoal/20 backdrop-blur-sm animate-fadeIn">
            <div className="flex items-center mb-8 relative">
                <button onClick={() => setShowSearch(!showSearch)} className={`p-2 rounded-full transition-all flex items-center justify-center ${showSearch ? 'bg-pale-yellow text-charcoal' : 'text-cream hover:bg-charcoal/30'}`}><SearchIcon className="h-6 w-6" /></button>
                <h3 className="flex-1 text-2xl sm:text-3xl font-bold text-center text-cream uppercase tracking-tight mx-4">{title}</h3>
                <button onClick={() => fetchData(false)} className="text-cream hover:text-pale-yellow p-2 rounded-full hover:bg-charcoal/30 transition-all"><RefreshIcon className={`h-6 w-6 ${isRefreshing ? 'animate-spin' : ''}`} /></button>
            </div>
            
            {!viewingCabinetRow && !viewingPMRow && (
                <div className="mb-6 space-y-4">
                    {showSearch && (
                        <div className="relative w-full animate-fadeIn">
                            <span className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none"><SearchIcon className="h-5 w-5 text-cream/50" /></span>
                            <input ref={searchInputRef} type="text" className="block w-full pl-12 pr-12 py-3 border border-charcoal/40 rounded-lg bg-charcoal/30 text-cream placeholder-cream/40 sm:text-base focus:ring-2 focus:ring-pale-yellow outline-none transition-all" placeholder="Search..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                        </div>
                    )}
                    {isEquipmentView && (
                        <div className="flex flex-row gap-4 items-end">
                            <div className="flex-1 max-w-[200px]"><label className="text-cream/80 text-[10px] font-bold uppercase mb-1 block">Area:</label>
                                <select value={selectedAreaFilter} onChange={(e) => { setSelectedAreaFilter(e.target.value); setSelectedCabinet('All'); }} className="w-full px-3 py-2 bg-charcoal/40 border border-charcoal/20 rounded-lg text-cream text-sm font-bold focus:ring-2 focus:ring-pale-yellow outline-none">
                                    {areas.map(a => <option key={a} value={a} className="bg-charcoal">{a}</option>)}
                                </select>
                            </div>
                        </div>
                    )}
                    {isStockView && typeColumnIndex !== -1 && (
                        <div className="flex-1 max-w-[200px]"><label className="text-cream/80 text-[10px] font-bold uppercase mb-1 block">Type:</label>
                            <select value={selectedType} onChange={(e) => setSelectedType(e.target.value)} className="w-full px-3 py-2 bg-charcoal/40 border border-charcoal/20 rounded-lg text-cream text-sm font-bold focus:ring-2 focus:ring-pale-yellow outline-none">
                                {types.map(t => <option key={t} value={t} className="bg-charcoal">{t}</option>)}
                            </select>
                        </div>
                    )}
                </div>
            )}

            {isEquipmentView ? (
                viewingCabinetRow ? renderCabinetDetails() : (
                    <div className="overflow-x-auto rounded-xl border border-charcoal/50 shadow-2xl bg-charcoal/10">
                        <table className="min-w-full border-collapse">
                            <thead className="bg-charcoal sticky top-0 z-40">
                                <tr>
                                    <th className="px-5 py-4 text-left text-[11px] font-black text-cream/70 uppercase tracking-widest border-b border-teal/40">Area</th>
                                    <th className="px-5 py-4 text-left text-[11px] font-black text-cream/70 uppercase tracking-widest border-b border-teal/40">Cabinet</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/20">
                                {filteredBodyRows.length > 0 ? filteredBodyRows.map((row, rIdx) => (
                                    <tr key={rIdx} className="hover:bg-charcoal/40 transition-colors group">
                                        <td className="px-5 py-4 whitespace-nowrap text-sm font-medium text-cream border-b border-white/10">{row[areaIdx]}</td>
                                        <td className="px-5 py-4 whitespace-nowrap text-sm font-medium text-cream flex items-center justify-between border-b border-white/10">
                                            <span>{row[cabIdx]}</span>
                                            <button onClick={() => setViewingCabinetRow(row)} className="ml-4 p-2 bg-pale-yellow/10 hover:bg-pale-yellow text-pale-yellow hover:text-charcoal rounded-lg border border-pale-yellow/30 transition-all flex items-center gap-1 text-[10px] font-black uppercase">View Details</button>
                                        </td>
                                    </tr>
                                )) : (
                                    <tr><td colSpan={2} className="px-5 py-20 text-center text-cream/30 italic">No cabinets found.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )
            ) : isPMView && viewingPMRow ? renderPMDetails() : (
                <div className="overflow-x-auto rounded-xl border border-charcoal/50 shadow-2xl bg-charcoal/10 max-h-[600px] overflow-y-auto">
                    <table className="min-w-full border-collapse">
                        <thead className="bg-charcoal sticky top-0 z-40">
                            <tr>
                                {processedData && processedData[0]?.map((h, i) => (
                                    <th key={i} className="px-5 py-4 text-left text-[10px] font-black text-cream/70 uppercase tracking-wider border-b border-teal/40 whitespace-nowrap">{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-white/20">
                            {filteredBodyRows.length > 0 ? filteredBodyRows.map((row, rIdx) => (
                                <tr 
                                    key={rIdx} 
                                    className={`hover:bg-charcoal/40 transition-colors ${isPMView ? 'cursor-pointer group' : ''}`}
                                    onClick={isPMView ? () => setViewingPMRow(row) : undefined}
                                >
                                    {row.map((cell, cIdx) => {
                                        const isImage = checkIfImage(cell);
                                        const header = processedData ? processedData[0][cIdx] : '';
                                        const displayVal = isImage ? cell : formatDisplayValue(cell, header);
                                        
                                        return (
                                            <td key={cIdx} className="px-5 py-4 whitespace-nowrap text-xs text-cream/90 border-b border-white/10 relative">
                                                {isImage ? (
                                                    <button onClick={(e) => { e.stopPropagation(); setPreviewImage({ url: String(cell), title: `Record ${rIdx + 1}` }); }} className="h-10 w-16 bg-charcoal/50 rounded overflow-hidden hover:ring-2 hover:ring-pale-yellow transition-all">
                                                        <img src={String(cell)} className="h-full w-full object-cover" alt="Cell" />
                                                    </button>
                                                ) : String(displayVal)}
                                                {isPMView && cIdx === row.length - 1 && (
                                                    <div className="absolute right-2 inset-y-0 flex items-center opacity-0 group-hover:opacity-100 transition-opacity">
                                                        <span className="text-[10px] font-bold text-pale-yellow px-2 py-1 bg-charcoal rounded border border-pale-yellow/30">VIEW</span>
                                                    </div>
                                                )}
                                            </td>
                                        );
                                    })}
                                </tr>
                            )) : (
                                <tr><td colSpan={processedData?.[0]?.length || 1} className="px-5 py-20 text-center text-cream/30 italic">No records found.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            {previewImage && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md" onClick={() => setPreviewImage(null)}>
                    <div className="relative max-w-4xl w-full" onClick={e => e.stopPropagation()}>
                        <button className="absolute -top-12 right-0 text-white font-bold" onClick={() => setPreviewImage(null)}>Close [X]</button>
                        <img src={previewImage.url} alt={previewImage.title} className="w-full h-auto rounded-lg shadow-2xl max-h-[80vh] object-contain" />
                        <p className="mt-4 text-center text-pale-yellow font-bold uppercase">{previewImage.title}</p>
                    </div>
                </div>
            )}
        </div>
    );
};

export default SheetDataViewer;
