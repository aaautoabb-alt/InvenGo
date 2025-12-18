
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Area } from '../types';
import { LoadingSpinner, ErrorIcon, SearchIcon, RefreshIcon } from './icons';

interface SheetDataViewerProps {
    title: string;
    area: Area;
    dataType: 'stock' | 'stock_abb' | 'stock_supcon' | 'equipment' | 'pm_ups' | 'pm_ac450';
    customScriptUrl?: string; // Optional prop for custom backend URL
}

const DEFAULT_GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbx03kVQ0fRNdbIeE0e9hfhiWAIj4F2iPT25B06WVoZwSZLl60-1ef8ypap3FST8L_F4/exec';

const SheetDataViewer: React.FC<SheetDataViewerProps> = ({ title, area, dataType, customScriptUrl }) => {
    const [data, setData] = useState<string[][] | null>(null);
    const [loading, setLoading] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [selectedType, setSelectedType] = useState<string>('All');
    const [searchTerm, setSearchTerm] = useState<string>('');
    const [previewImage, setPreviewImage] = useState<{ url: string, title: string } | null>(null);
    const isMountedRef = useRef(true);

    const isPMView = useMemo(() => dataType === 'pm_ups' || dataType === 'pm_ac450', [dataType]);
    const isAc450 = useMemo(() => dataType === 'pm_ac450', [dataType]);
    const headerRowCount = useMemo(() => (isPMView ? 1 : (dataType.includes('stock') ? 1 : 4)), [isPMView, dataType]);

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
                if (result.success && Array.isArray(result.data)) { setData(result.data); if (isInitialLoad) setError(null); }
                else throw new Error(result.error || 'Invalid data');
            })
            .catch(err => { if (isMountedRef.current && isInitialLoad) setError(err.message); })
            .finally(() => { if (isMountedRef.current) { if (isInitialLoad) setLoading(false); setIsRefreshing(false); } });
    }, [area, dataType, customScriptUrl]);
    
    useEffect(() => {
        fetchData(true);
        const intervalId = setInterval(() => fetchData(false), 60000);
        return () => clearInterval(intervalId);
    }, [fetchData]);

    const renderCellValue = (value: any, header: string) => {
        if (!value || String(value).trim() === '') return '-';
        const lowerHeader = header.toLowerCase();
        const strValue = String(value);
        
        const isImageColumn = lowerHeader.includes('pic') || lowerHeader.includes('photo') || lowerHeader.includes('image');
        const isBase64 = strValue.startsWith('data:image');
        const isUrl = strValue.startsWith('http');
        
        if (isImageColumn && (isBase64 || isUrl)) {
            return (
                <button 
                    onClick={() => setPreviewImage({ url: strValue, title: header })}
                    className="relative group inline-flex items-center justify-center p-0.5 bg-charcoal/20 rounded border border-charcoal/30 hover:border-pale-yellow transition-all shadow-sm focus:outline-none focus:ring-2 focus:ring-pale-yellow"
                >
                    <img src={strValue} alt={header} className="h-12 w-16 object-cover rounded-sm" onError={(e) => { (e.target as HTMLImageElement).parentElement!.style.display = 'none'; }} />
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 bg-black/40 transition-opacity rounded-sm">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                    </div>
                </button>
            );
        }

        if (lowerHeader.includes('date') || lowerHeader.includes('time')) {
            try {
                if (/^\d{2}\/\d{2}\/\d{4}/.test(strValue)) return strValue.split(' ')[0];
                const date = new Date(value);
                if (!isNaN(date.getTime())) return `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`;
            } catch (e) { return strValue; }
        }
        return strValue;
    };

    const processedData = useMemo(() => {
        if (!data || data.length === 0) return data;
        let resultData = data;
        if (isPMView) {
            const headers = resultData[0];
            const body = resultData.slice(1);
            body.sort((a, b) => {
                const dateA = new Date(a[1]);
                const dateB = new Date(b[1]);
                if (isNaN(dateA.getTime())) return 1;
                if (isNaN(dateB.getTime())) return -1;
                return dateB.getTime() - dateA.getTime();
            });
            return [headers, ...body];
        }
        return resultData;
    }, [data, dataType, isPMView]);

    const filteredBodyRows = useMemo(() => {
        let rows = processedData?.slice(headerRowCount) || [];
        if (searchTerm) {
            const term = searchTerm.toLowerCase();
            rows = rows.filter(r => r.some(c => c && String(c).toLowerCase().includes(term)));
        }
        return rows;
    }, [processedData, searchTerm, headerRowCount]);

    if (loading) return <div className="flex flex-col items-center justify-center p-12 bg-teal rounded-lg"><LoadingSpinner /><p className="mt-4 text-cream/70">กำลังดึงข้อมูล...</p></div>;
    if (error) return <div className="flex flex-col items-center justify-center p-8 bg-red-500/10 border border-red-500 text-red-300 rounded-lg"><ErrorIcon /><h3 className="text-xl font-semibold mt-4">เกิดข้อผิดพลาด</h3><p>{error}</p></div>;

    const headers = processedData?.[0] || [];

    return (
        <div className="bg-teal p-4 sm:p-6 rounded-lg shadow-xl border border-charcoal/20">
            <div className="flex items-center justify-between mb-6">
                <div className="w-8"></div>
                <h3 className="text-2xl font-semibold text-center text-pale-yellow">{title}</h3>
                <button onClick={() => fetchData(false)} className="text-cream hover:text-pale-yellow p-2 rounded-full hover:bg-charcoal/30 transition-all"><RefreshIcon className={`h-6 w-6 ${isRefreshing ? 'animate-spin' : ''}`} /></button>
            </div>
            
            <div className="mb-6 relative max-w-md">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><SearchIcon className="h-5 w-5 text-cream/50" /></span>
                <input type="text" className="block w-full pl-10 pr-3 py-2 border border-charcoal rounded-md bg-charcoal/50 text-cream placeholder-cream/50 sm:text-sm focus:ring-2 focus:ring-pale-yellow outline-none" placeholder="ค้นหาข้อมูล..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            </div>

            <div className="overflow-x-auto rounded-lg border border-charcoal/50 shadow-inner bg-charcoal/10">
                <table className="min-w-full border-collapse">
                    <thead className="bg-charcoal/90 sticky top-0 z-10">
                        <tr>
                            {headers.map((header, cIdx) => (
                                <th key={cIdx} className="px-4 py-3 text-left text-xs font-bold text-pale-yellow uppercase tracking-wider border-b border-teal/40 whitespace-nowrap">{header}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className={isAc450 ? "" : "divide-y divide-teal/10"}>
                        {filteredBodyRows.length > 0 ? (
                            filteredBodyRows.map((row, rIdx) => (
                                <tr key={rIdx} className={`${isPMView && rIdx % 2 === 0 ? 'bg-charcoal/10' : ''} ${isAc450 ? 'border-b border-pale-yellow/40' : ''} hover:bg-charcoal/40 transition-colors`}>
                                    {row.map((cell, cIdx) => (
                                        <td key={cIdx} className="px-4 py-4 whitespace-nowrap text-sm text-cream/90 border-r border-teal/5 last:border-r-0">
                                            {renderCellValue(cell, headers[cIdx] || '')}
                                        </td>
                                    ))}
                                </tr>
                            ))
                        ) : (
                            <tr><td colSpan={headers.length} className="px-4 py-12 text-center text-cream/50 italic">ไม่พบข้อมูล</td></tr>
                        )}
                    </tbody>
                </table>
            </div>

            {previewImage && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-fadeIn" onClick={() => setPreviewImage(null)}>
                    <div className="relative max-w-5xl w-full flex flex-col items-center">
                        <button className="absolute -top-14 right-0 text-cream bg-charcoal/50 p-2 rounded-full"><svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" /></svg></button>
                        <div className="bg-charcoal p-2 rounded-lg shadow-2xl border border-white/10" onClick={(e) => e.stopPropagation()}><img src={previewImage.url} alt={previewImage.title} className="max-w-full max-h-[80vh] object-contain rounded" /></div>
                        <p className="mt-4 text-pale-yellow text-xl font-medium">{previewImage.title}</p>
                    </div>
                </div>
            )}
        </div>
    );
};

export default SheetDataViewer;
