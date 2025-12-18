
import React, { useState, useEffect } from 'react';
import { LoadingSpinner, SuccessIcon, ErrorIcon } from './icons';

interface CreatePmAc450FormProps {
  scriptUrl: string;
  onCancel: () => void;
  onSuccess?: () => void;
}

// Utility to normalize string for comparison
const normalize = (s: string) => s.toLowerCase().trim();

// --- FIELD HIDING CONFIGURATIONS ---

const HIDDEN_FIELDS_MAP: Record<string, string[]> = {
  'Cooking': [
    'S100-3 IN-A (Vac)', 'S100-3 IN-B (Vac)', 'S100-3 OUT-A (Vdc)', 'S100-3 OUT-B (Vdc)',
    'S800-1 IN-A (Vac)', 'S800-1 IN-B (Vac)', 'S800-1 OUT-A (Vdc)', 'S800-1 OUT-B (Vdc)',
    'S800-2 IN-A (Vac)', 'S800-2 IN-B (Vac)', 'S800-2 OUT-A (Vdc)', 'S800-2 OUT-B (Vdc)',
    'S800-3 IN-A (Vac)', 'S800-3 IN-B (Vac)', 'S800-3 OUT-A (Vdc)', 'S800-3 OUT-B (Vdc)',
    'S800-4 IN-A (Vac)', 'S800-4 IN-B (Vac)', 'S800-4 OUT-A (Vdc)', 'S800-4 OUT-B (Vdc)'
  ],
  'Screening': [
    'All DSBC172/173 status', 'DSSS171 status',
    'S100-1 IN-A (Vac)', 'S100-1 IN-B (Vac)', 'S100-1 OUT-A (Vdc)', 'S100-1 OUT-B (Vdc)',
    'S100-2 IN-A (Vac)', 'S100-2 IN-B (Vac)', 'S100-2 OUT-A (Vdc)', 'S100-2 OUT-B (Vdc)',
    'S100-3 IN-A (Vac)', 'S100-3 IN-B (Vac)', 'S100-3 OUT-A (Vdc)', 'S100-3 OUT-B (Vdc)',
    'S800-3 IN-A (Vac)', 'S800-3 IN-B (Vac)', 'S800-3 OUT-A (Vdc)', 'S800-3 OUT-B (Vdc)',
    'S800-4 IN-A (Vac)', 'S800-4 IN-B (Vac)', 'S800-4 OUT-A (Vdc)', 'S800-4 OUT-B (Vdc)'
  ],
  'Bleaching': [
    'S100-3 IN-A (Vac)', 'S100-3 IN-B (Vac)', 'S100-3 OUT-A (Vdc)', 'S100-3 OUT-B (Vdc)',
    'S800-2 IN-A (Vac)', 'S800-2 IN-B (Vac)', 'S800-2 OUT-A (Vdc)', 'S800-2 OUT-B (Vdc)',
    'S800-3 IN-A (Vac)', 'S800-3 IN-B (Vac)', 'S800-3 OUT-A (Vdc)', 'S800-3 OUT-B (Vdc)',
    'S800-4 IN-A (Vac)', 'S800-4 IN-B (Vac)', 'S800-4 OUT-A (Vdc)', 'S800-4 OUT-B (Vdc)'
  ],
  'PulpDry': [
    'S800-1 IN-A (Vac)', 'S800-1 IN-B (Vac)', 'S800-1 OUT-A (Vdc)', 'S800-1 OUT-B (Vdc)',
    'S800-2 IN-A (Vac)', 'S800-2 IN-B (Vac)', 'S800-2 OUT-A (Vdc)', 'S800-2 OUT-B (Vdc)',
    'S800-3 IN-A (Vac)', 'S800-3 IN-B (Vac)', 'S800-3 OUT-A (Vdc)', 'S800-3 OUT-B (Vdc)',
    'S800-4 IN-A (Vac)', 'S800-4 IN-B (Vac)', 'S800-4 OUT-A (Vdc)', 'S800-4 OUT-B (Vdc)'
  ],
  'LimeKiln2': [
    'S100-3 IN-A (Vac)', 'S100-3 IN-B (Vac)', 'S100-3 OUT-A (Vdc)', 'S100-3 OUT-B (Vdc)',
    'S800-1 IN-A (Vac)', 'S800-1 IN-B (Vac)', 'S800-1 OUT-A (Vdc)', 'S800-1 OUT-B (Vdc)',
    'S800-2 IN-A (Vac)', 'S800-2 IN-B (Vac)', 'S800-2 OUT-A (Vdc)', 'S800-2 OUT-B (Vdc)',
    'S800-3 IN-A (Vac)', 'S800-3 IN-B (Vac)', 'S800-3 OUT-A (Vdc)', 'S800-3 OUT-B (Vdc)',
    'S800-4 IN-A (Vac)', 'S800-4 IN-B (Vac)', 'S800-4 OUT-A (Vdc)', 'S800-4 OUT-B (Vdc)'
  ],
  'LQP2': [
    'All DSBC172/173 status', 'DSSS171 status',
    'S100-1 IN-A (Vac)', 'S100-1 IN-B (Vac)', 'S100-1 OUT-A (Vdc)', 'S100-1 OUT-B (Vdc)',
    'S100-2 IN-A (Vac)', 'S100-2 IN-B (Vac)', 'S100-2 OUT-A (Vdc)', 'S100-2 OUT-B (Vdc)',
    'S100-3 IN-A (Vac)', 'S100-3 IN-B (Vac)', 'S100-3 OUT-A (Vdc)', 'S100-3 OUT-B (Vdc)',
    'S800-2 IN-A (Vac)', 'S800-2 IN-B (Vac)', 'S800-2 OUT-A (Vdc)', 'S800-2 OUT-B (Vdc)',
    'S800-3 IN-A (Vac)', 'S800-3 IN-B (Vac)', 'S800-3 OUT-A (Vdc)', 'S800-3 OUT-B (Vdc)',
    'S800-4 IN-A (Vac)', 'S800-4 IN-B (Vac)', 'S800-4 OUT-A (Vdc)', 'S800-4 OUT-B (Vdc)'
  ],
  'MillWide': [
    'S100-2 IN-A (Vac)', 'S100-2 IN-B (Vac)', 'S100-2 OUT-A (Vdc)', 'S100-2 OUT-B (Vdc)',
    'S100-3 IN-A (Vac)', 'S100-3 IN-B (Vac)', 'S100-3 OUT-A (Vdc)', 'S100-3 OUT-B (Vdc)',
    'S800-2 IN-A (Vac)', 'S800-2 IN-B (Vac)', 'S800-2 OUT-A (Vdc)', 'S800-2 OUT-B (Vdc)',
    'S800-3 IN-A (Vac)', 'S800-3 IN-B (Vac)', 'S800-3 OUT-A (Vdc)', 'S800-3 OUT-B (Vdc)',
    'S800-4 IN-A (Vac)', 'S800-4 IN-B (Vac)', 'S800-4 OUT-A (Vdc)', 'S800-4 OUT-B (Vdc)'
  ],
  'Sootblow': [
    'All DSBC172/173 status', 'DSSS171 status',
    'S100-1 IN-A (Vac)', 'S100-1 IN-B (Vac)', 'S100-1 OUT-A (Vdc)', 'S100-1 OUT-B (Vdc)',
    'S100-2 IN-A (Vac)', 'S100-2 IN-B (Vac)', 'S100-2 OUT-A (Vdc)', 'S100-2 OUT-B (Vdc)',
    'S100-3 IN-A (Vac)', 'S100-3 IN-B (Vac)', 'S100-3 OUT-A (Vdc)', 'S100-3 OUT-B (Vdc)',
    'S800-3 IN-A (Vac)', 'S800-3 IN-B (Vac)', 'S800-3 OUT-A (Vdc)', 'S800-3 OUT-B (Vdc)',
    'S800-4 IN-A (Vac)', 'S800-4 IN-B (Vac)', 'S800-4 OUT-A (Vdc)', 'S800-4 OUT-B (Vdc)'
  ],
  'Boiler': [
    'S100-3 IN-A (Vac)', 'S100-3 IN-B (Vac)', 'S100-3 OUT-A (Vdc)', 'S100-3 OUT-B (Vdc)',
    'S800-3 IN-A (Vac)', 'S800-3 IN-B (Vac)', 'S800-3 OUT-A (Vdc)', 'S800-3 OUT-B (Vdc)',
    'S800-4 IN-A (Vac)', 'S800-4 IN-B (Vac)', 'S800-4 OUT-A (Vdc)', 'S800-4 OUT-B (Vdc)'
  ],
  'Evaporation': [
    'S100-3 IN-A (Vac)', 'S100-3 IN-B (Vac)', 'S100-3 OUT-A (Vdc)', 'S100-3 OUT-B (Vdc)',
    'S800-1 IN-A (Vac)', 'S800-1 IN-B (Vac)', 'S800-1 OUT-A (Vdc)', 'S800-1 OUT-B (Vdc)',
    'S800-2 IN-A (Vac)', 'S800-2 IN-B (Vac)', 'S800-2 OUT-A (Vdc)', 'S800-2 OUT-B (Vdc)',
    'S800-3 IN-A (Vac)', 'S800-3 IN-B (Vac)', 'S800-3 OUT-A (Vdc)', 'S800-3 OUT-B (Vdc)',
    'S800-4 IN-A (Vac)', 'S800-4 IN-B (Vac)', 'S800-4 OUT-A (Vdc)', 'S800-4 OUT-B (Vdc)'
  ],
  'WTP2,3': [
    'S100-1 IN-A (Vac)', 'S100-1 IN-B (Vac)', 'S100-1 OUT-A (Vdc)', 'S100-1 OUT-B (Vdc)',
    'S100-2 IN-A (Vac)', 'S100-2 IN-B (Vac)', 'S100-2 OUT-A (Vdc)', 'S100-2 OUT-B (Vdc)',
    'S100-3 IN-A (Vac)', 'S100-3 IN-B (Vac)', 'S100-3 OUT-A (Vdc)', 'S100-3 OUT-B (Vdc)',
    'S800-1 IN-A (Vac)', 'S800-1 IN-B (Vac)', 'S800-1 OUT-A (Vdc)', 'S800-1 OUT-B (Vdc)',
    'S800-2 IN-A (Vac)', 'S800-2 IN-B (Vac)', 'S800-2 OUT-A (Vdc)', 'S800-2 OUT-B (Vdc)',
    'S800-3 IN-A (Vac)', 'S800-3 IN-B (Vac)', 'S800-3 OUT-A (Vdc)', 'S800-3 OUT-B (Vdc)',
    'S800-4 IN-A (Vac)', 'S800-4 IN-B (Vac)', 'S800-4 OUT-A (Vdc)', 'S800-4 OUT-B (Vdc)'
  ],
  'ETP2,3': [
    'S100-1 IN-A (Vac)', 'S100-1 IN-B (Vac)', 'S100-1 OUT-A (Vdc)', 'S100-1 OUT-B (Vdc)',
    'S100-2 IN-A (Vac)', 'S100-2 IN-B (Vac)', 'S100-2 OUT-A (Vdc)', 'S100-2 OUT-B (Vdc)',
    'S100-3 IN-A (Vac)', 'S100-3 IN-B (Vac)', 'S100-3 OUT-A (Vdc)', 'S100-3 OUT-B (Vdc)',
    'S800-1 IN-A (Vac)', 'S800-1 IN-B (Vac)', 'S800-1 OUT-A (Vdc)', 'S800-1 OUT-B (Vdc)',
    'S800-2 IN-A (Vac)', 'S800-2 IN-B (Vac)', 'S800-2 OUT-A (Vdc)', 'S800-2 OUT-B (Vdc)',
    'S800-3 IN-A (Vac)', 'S800-3 IN-B (Vac)', 'S800-3 OUT-A (Vdc)', 'S800-3 OUT-B (Vdc)',
    'S800-4 IN-A (Vac)', 'S800-4 IN-B (Vac)', 'S800-4 OUT-A (Vdc)', 'S800-4 OUT-B (Vdc)'
  ],
  'Boiler7': [
    'S800-1 IN-A (Vac)', 'S800-1 IN-B (Vac)', 'S800-1 OUT-A (Vdc)', 'S800-1 OUT-B (Vdc)',
    'S800-2 IN-A (Vac)', 'S800-2 IN-B (Vac)', 'S800-2 OUT-A (Vdc)', 'S800-2 OUT-B (Vdc)',
    'S800-3 IN-A (Vac)', 'S800-3 IN-B (Vac)', 'S800-3 OUT-A (Vdc)', 'S800-3 OUT-B (Vdc)',
    'S800-4 IN-A (Vac)', 'S800-4 IN-B (Vac)', 'S800-4 OUT-A (Vdc)', 'S800-4 OUT-B (Vdc)'
  ],
  'Boiler8': [
    'S800-1 IN-A (Vac)', 'S800-1 IN-B (Vac)', 'S800-1 OUT-A (Vdc)', 'S800-1 OUT-B (Vdc)',
    'S800-2 IN-A (Vac)', 'S800-2 IN-B (Vac)', 'S800-2 OUT-A (Vdc)', 'S800-2 OUT-B (Vdc)',
    'S800-3 IN-A (Vac)', 'S800-3 IN-B (Vac)', 'S800-3 OUT-A (Vdc)', 'S800-3 OUT-B (Vdc)',
    'S800-4 IN-A (Vac)', 'S800-4 IN-B (Vac)', 'S800-4 OUT-A (Vdc)', 'S800-4 OUT-B (Vdc)'
  ],
  'Turbine7': [
    'S800-1 IN-A (Vac)', 'S800-1 IN-B (Vac)', 'S800-1 OUT-A (Vdc)', 'S800-1 OUT-B (Vdc)',
    'S800-2 IN-A (Vac)', 'S800-2 IN-B (Vac)', 'S800-2 OUT-A (Vdc)', 'S800-2 OUT-B (Vdc)',
    'S800-3 IN-A (Vac)', 'S800-3 IN-B (Vac)', 'S800-3 OUT-A (Vdc)', 'S800-3 OUT-B (Vdc)',
    'S800-4 IN-A (Vac)', 'S800-4 IN-B (Vac)', 'S800-4 OUT-A (Vdc)', 'S800-4 OUT-B (Vdc)'
  ],
  'Turbine8': [
    'S800-1 IN-A (Vac)', 'S800-1 IN-B (Vac)', 'S800-1 OUT-A (Vdc)', 'S800-1 OUT-B (Vdc)',
    'S800-2 IN-A (Vac)', 'S800-2 IN-B (Vac)', 'S800-2 OUT-A (Vdc)', 'S800-2 OUT-B (Vdc)',
    'S800-3 IN-A (Vac)', 'S800-3 IN-B (Vac)', 'S800-3 OUT-A (Vdc)', 'S800-3 OUT-B (Vdc)',
    'S800-4 IN-A (Vac)', 'S800-4 IN-B (Vac)', 'S800-4 OUT-A (Vdc)', 'S800-4 OUT-B (Vdc)'
  ],
  'Demin': [
    'All DSBC172/173 status', 'DSSS171 status',
    'S100-1 IN-A (Vac)', 'S100-1 IN-B (Vac)', 'S100-1 OUT-A (Vdc)', 'S100-1 OUT-B (Vdc)',
    'S100-2 IN-A (Vac)', 'S100-2 IN-B (Vac)', 'S100-2 OUT-A (Vdc)', 'S100-2 OUT-B (Vdc)',
    'S100-3 IN-A (Vac)', 'S100-3 IN-B (Vac)', 'S100-3 OUT-A (Vdc)', 'S100-3 OUT-B (Vdc)'
  ]
};

const CreatePmAc450Form: React.FC<CreatePmAc450FormProps> = ({ scriptUrl, onCancel, onSuccess }) => {
  const [headers, setHeaders] = useState<string[]>([]);
  const [loadingHeaders, setLoadingHeaders] = useState(true);
  const [headerError, setHeaderError] = useState<string | null>(null);
  const [formData, setFormData] = useState<Record<string, string>>({});
  
  // Reference Data State
  const [refData, setRefData] = useState<{area: string, plant: string, netNode: string}[]>([]);
  const [areaOptions, setAreaOptions] = useState<string[]>([]); 
  const [plantOptions, setPlantOptions] = useState<string[]>([]);
  
  // Validation State for Work Order
  const [existingWorkOrders, setExistingWorkOrders] = useState<Set<string>>(new Set());
  const [workOrderError, setWorkOrderError] = useState<string>('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false); 
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [processingImage, setProcessingImage] = useState<string | null>(null);

  // Pagination State
  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = 4;

  useEffect(() => {
    let isMounted = true;
    const fetchData = async () => {
      try {
        setLoadingHeaders(true);
        
        // Fetch headers and initial form setup from PM AC450 Controller sheet
        const url = new URL(scriptUrl);
        url.searchParams.set('action', 'getData');
        url.searchParams.set('type', 'pm_ac450');
        url.searchParams.set('_t', Date.now().toString());

        const res = await fetch(url.toString(), { credentials: 'omit' });
        const json = await res.json();

        if (isMounted) {
          if (json.success && Array.isArray(json.data) && json.data.length > 0) {
            const sheetHeaders = json.data[0].map((h: any) => String(h).trim()).filter((h: string) => h !== '');
            setHeaders(sheetHeaders);

            // Extract existing Work Orders for validation from Column A (index 0)
            const existing = new Set<string>();
            for (let i = 1; i < json.data.length; i++) {
                const row = json.data[i];
                // Always check Column A as per request
                if (row[0]) {
                    existing.add(normalize(String(row[0])));
                }
            }
            setExistingWorkOrders(existing);

            const initialData: Record<string, string> = {};
            const now = new Date();
            const currentLocalDate = new Date(now.getTime() - (now.getTimezoneOffset() * 60000)).toISOString().slice(0, 10);

            sheetHeaders.forEach((header: string) => {
               const lowerHeader = header.toLowerCase();
               if (lowerHeader.includes('date') || lowerHeader.includes('time')) {
                   initialData[header] = currentLocalDate;
               } else {
                   initialData[header] = '';
               }
            });
            setFormData(initialData);
            setHeaderError(null);
          } else {
            throw new Error('No data found in PM AC450 Controller sheet.');
          }
        }
        
        // --- Fetch Area and Plant reference data specifically using action=getAreaData ---
        const areaUrl = new URL(scriptUrl);
        areaUrl.searchParams.set('action', 'getAreaData'); // Correct action to fetch Area_ref sheet
        areaUrl.searchParams.set('_t', Date.now().toString());
        
        const areaRes = await fetch(areaUrl.toString(), { credentials: 'omit' });
        const areaJson = await areaRes.json();
        
        if (isMounted && areaJson.success && Array.isArray(areaJson.data) && areaJson.data.length > 1) {
            /**
             * Mapping Area_ref logic (based on your Apps Script logic):
             * Row 0 is header
             * Column A (0) -> Area
             * Column B (1) -> Plant
             * Column C (2) -> Net Node
             */
            const references: {area: string, plant: string, netNode: string}[] = areaJson.data.slice(1).map((row: any[]) => ({
                area: String(row[0] || '').trim(),
                plant: String(row[1] || '').trim(),
                netNode: String(row[2] || '').trim()
            })).filter((item: {area: string}) => item.area !== '' && normalize(item.area) !== 'area');

            setRefData(references);
            // Unique Areas from Column A sorted alphabetically
            const uniqueAreas: string[] = Array.from(new Set(references.map((r) => r.area))).sort();
            setAreaOptions(uniqueAreas);
        }
      } catch (err: any) {
        if (isMounted) setHeaderError(err.message || "Failed to load form fields.");
      } finally {
        if (isMounted) setLoadingHeaders(false);
      }
    };
    fetchData();
    return () => { isMounted = false; };
  }, [scriptUrl]);

  const areaHeaderName = headers.find(h => normalize(h) === 'area');
  const currentAreaValue = areaHeaderName ? formData[areaHeaderName] : '';
  
  useEffect(() => {
      if (!currentAreaValue) {
          setPlantOptions([]);
          return;
      }
      const availablePlants = refData
          .filter(item => item.area === currentAreaValue)
          .map(item => item.plant)
          .filter(p => p !== '');
      
      setPlantOptions(Array.from(new Set(availablePlants)).sort());
  }, [currentAreaValue, refData]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    const normalizedName = normalize(name);

    // Validation for Work Order (Checking if it's the first column field)
    // We assume the field at index 0 in the headers array corresponds to Column A
    if (name === headers[0] || (normalizedName.includes('work') && normalizedName.includes('order'))) {
        const trimmed = normalize(value);
        if (trimmed !== '' && existingWorkOrders.has(trimmed)) {
            setWorkOrderError(`Work Order "${value}" ซ้ำกับข้อมูลที่มีอยู่แล้ว`);
        } else {
            setWorkOrderError('');
        }
    }

    if (normalizedName === 'area') {
         const plantHeader = headers.find(k => normalize(k) === 'plant');
         const netNodeHeader = headers.find(k => normalize(k).includes('net') && normalize(k).includes('node'));
         
         const updates: Record<string, string> = { [name]: value };
         if (plantHeader) updates[plantHeader] = '';
         if (netNodeHeader) updates[netNodeHeader] = '';
         
         setFormData(prev => ({ ...prev, ...updates }));
         return;
    }

    if (normalizedName === 'plant') {
         const netNodeHeader = headers.find(k => normalize(k).includes('net') && normalize(k).includes('node'));
         if (netNodeHeader) {
             const match = refData.find(r => r.plant === value && (!currentAreaValue || r.area === currentAreaValue));
             setFormData(prev => ({ 
                 ...prev, 
                 [name]: value, 
                 [netNodeHeader]: match ? match.netNode : (prev[netNodeHeader] || '') 
             }));
             return;
         }
    }
    
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const resizeImage = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          if (width > 800) {
            height = (height * 800) / width;
            width = 800;
          }
          canvas.width = width; canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
             ctx.drawImage(img, 0, 0, width, height);
             resolve(canvas.toDataURL('image/jpeg', 0.7));
          } else reject(new Error("Canvas context error"));
        };
        img.onerror = () => reject(new Error("Failed to load image"));
        if (event.target?.result) img.src = event.target.result as string;
      };
      reader.onerror = error => reject(error);
      reader.readAsDataURL(file);
    });
  };

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>, headerName: string) => {
      const file = e.target.files?.[0];
      if (file) {
          try {
              setProcessingImage(headerName);
              const base64 = await resizeImage(file);
              setFormData(prev => ({ ...prev, [headerName]: base64 }));
          } catch (err) { alert("Failed to process image."); } finally { setProcessingImage(null); }
      }
  };

  const formatDateForSheet = (isoString: string): string => {
      if (!isoString) return '';
      try {
          const date = new Date(isoString);
          if (isNaN(date.getTime())) return isoString;
          const day = String(date.getDate()).padStart(2, '0');
          const month = String(date.getMonth() + 1).padStart(2, '0');
          const year = date.getFullYear();
          return `${day}/${month}/${year}`;
      } catch (e) {
          return isoString;
      }
  };

  const handleNext = () => { 
      if (workOrderError) return; // Block next if error exists
      if (currentStep < totalSteps) { 
          setCurrentStep(prev => prev + 1); 
          window.scrollTo(0, 0); 
      } 
  };
  const handleBack = () => { if (currentStep > 1) setCurrentStep(prev => prev - 1); else onCancel(); };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (workOrderError) return; // Block submit if error exists

    if (currentStep < totalSteps) { handleNext(); return; }
    if (!isConfirming) { setIsConfirming(true); window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }); return; }
    if (isSubmitting) return;

    setIsSubmitting(true);
    setSubmitStatus('idle');
    setErrorMessage('');

    try {
      const formBody = new FormData();
      formBody.append('action', 'createPmAc450Entry');
      formBody.append('sheetName', 'PM AC450 Controller'); 

      headers.forEach(header => {
          const value = formData[header];
          const lower = header.toLowerCase();
          formBody.append(header, (lower.includes('date') || lower.includes('time')) && value ? formatDateForSheet(value) : value);
      });
      const res = await fetch(scriptUrl, { method: 'POST', credentials: 'omit', body: formBody });
      const result = await res.json();
      if (result.success) {
        setSubmitStatus('success');
        
        // Add new WO to existing set to prevent duplicates in current session
        if (formData[headers[0]]) {
            setExistingWorkOrders(prev => new Set(prev).add(normalize(formData[headers[0]])));
        }

        const resetData: Record<string, string> = {};
        const nowStr = new Date(new Date().getTime() - (new Date().getTimezoneOffset() * 60000)).toISOString().slice(0, 10);
        headers.forEach(h => { resetData[h] = (h.toLowerCase().includes('date') || h.toLowerCase().includes('time')) ? nowStr : ''; });
        setFormData(resetData);
        setCurrentStep(1);
        setIsConfirming(false);
        if (onSuccess) onSuccess();
        setTimeout(() => setSubmitStatus('idle'), 5000);
      } else throw new Error(result.error || 'Server error');
    } catch (err: any) {
      setSubmitStatus('error');
      setErrorMessage(err.message || 'Failed to submit');
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClasses = "w-full px-4 py-2 bg-charcoal/50 border border-charcoal rounded-md focus:outline-none focus:ring-2 focus:ring-pale-yellow text-cream text-sm placeholder-cream/50 transition-all";

  const renderField = (header: string) => {
      const lowerHeader = header.toLowerCase();
      const normHeader = normalize(header);
      const value = formData[header] || '';
      
      // Determine if this is the Work Order field (Column A)
      const isWorkOrderField = header === headers[0] || (normHeader.includes('work') && normHeader.includes('order'));
      const hasError = isWorkOrderField && !!workOrderError;

      if (lowerHeader.includes('pic') || lowerHeader.includes('photo') || lowerHeader.includes('image')) {
          const hasImage = !!value && value.startsWith('data:image');
          return (
              <div className="mt-1">
                  <input type="file" id={`file-${header}`} accept="image/*" capture="environment" onChange={(e) => handleImageChange(e, header)} className="hidden" />
                  {!hasImage ? (
                      <label htmlFor={`file-${header}`} className={`flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-charcoal rounded-lg cursor-pointer hover:bg-charcoal/30 transition-colors ${processingImage === header ? 'opacity-50' : ''}`}>
                          {processingImage === header ? <LoadingSpinner /> : (
                              <>
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-pale-yellow mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                                <span className="text-sm text-cream/80">Take Photo</span>
                              </>
                          )}
                      </label>
                  ) : (
                      <div className="relative w-full h-48 bg-charcoal/50 rounded-lg overflow-hidden border border-charcoal">
                          <img src={value} alt="Captured" className="w-full h-full object-contain" />
                          <div className="absolute bottom-0 left-0 right-0 p-2 bg-black/60 flex justify-center">
                             <label htmlFor={`file-${header}`} className="px-3 py-1 bg-teal hover:bg-teal/80 text-white text-xs rounded shadow cursor-pointer">Retake</label>
                          </div>
                      </div>
                  )}
              </div>
          );
      }

      if (lowerHeader.includes('date') || lowerHeader.includes('time')) return <input type="date" name={header} value={value} onChange={handleChange} className={inputClasses} required />;
      
      // --- AREA DROPDOWN ---
      if (normHeader === 'area') return (
        <select name={header} value={value} onChange={handleChange} className={inputClasses} required>
            <option value="">Select Area</option>
            {areaOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
        </select>
      );
      
      // --- PLANT DROPDOWN ---
      if (normHeader === 'plant') return (
        <select name={header} value={value} onChange={handleChange} className={`${inputClasses} ${!currentAreaValue ? 'opacity-50 cursor-not-allowed' : ''}`} disabled={!currentAreaValue} required>
            <option value="">{currentAreaValue ? (plantOptions.length > 0 ? "Select Plant" : "No Plants found") : "Select Area first"}</option>
            {plantOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
        </select>
      );
      
      if (lowerHeader.includes('remark') || lowerHeader.includes('note') || lowerHeader.includes('description') || lowerHeader.includes('comment')) return <textarea name={header} value={value} onChange={handleChange} rows={3} className={inputClasses} placeholder={`Enter ${header}...`} />;
      
      if (lowerHeader.includes('cpu processor module')) {
          const opts = ['P1', 'B1', 'P2', 'B2', 'N/A'];
          return (
              <div className="flex flex-nowrap gap-1">
                  {opts.map(opt => (
                      <button key={opt} type="button" onClick={() => setFormData(prev => ({ ...prev, [header]: opt }))}
                        className={`flex-1 py-2 px-1 rounded-md text-[10px] sm:text-xs font-bold border transition-all ${value === opt ? 'bg-pale-yellow text-charcoal border-pale-yellow shadow-md transform scale-105' : 'bg-charcoal/50 text-cream/70 border-charcoal hover:bg-charcoal/80'}`}
                      >
                        {opt}
                      </button>
                  ))}
              </div>
          );
      }

      const yesNoKeywords = ['fans operating', 'redundant'];
      if (yesNoKeywords.some(kw => lowerHeader.includes(kw))) {
          const opts = ['YES', 'NO'];
          return (
              <div className="flex gap-2">
                  {opts.map(opt => (
                      <button key={opt} type="button" onClick={() => setFormData(prev => ({ ...prev, [header]: opt }))}
                        className={`flex-1 py-2 px-2 rounded-md text-sm font-bold border transition-all duration-200 ${formData[header] === opt ? 'bg-pale-yellow text-charcoal border-pale-yellow shadow-md transform scale-105' : 'bg-charcoal/50 text-cream/70 border-charcoal hover:bg-charcoal/80 hover:text-cream'}`}>{opt}</button>
                  ))}
              </div>
          );
      }

      if (lowerHeader.includes('battery installed') || lowerHeader.includes('library card installed')) {
          const opts = ['INSTALLED', 'NOT INSTALLED'];
          return (
              <div className="flex gap-2">
                  {opts.map(opt => (
                      <button key={opt} type="button" onClick={() => setFormData(prev => ({ ...prev, [header]: opt }))}
                        className={`flex-1 py-2 px-1 rounded-md text-[10px] sm:text-xs font-bold border transition-all ${value === opt ? 'bg-pale-yellow text-charcoal border-pale-yellow shadow-md transform scale-105' : 'bg-charcoal/50 text-cream/70 border-charcoal hover:bg-charcoal/80'}`}
                      >
                        {opt}
                      </button>
                  ))}
              </div>
          );
      }

      const okNotOkKeywords = ['conditioning', 'condition', 'cleanliness', 'wiring', 'card', 'grounding', 'status', 'fuse'];
      if (okNotOkKeywords.some(kw => lowerHeader.includes(kw))) {
          const opts = ['OK', 'NOT OK'];
          return (
              <div className="flex gap-2">
                  {opts.map(opt => (
                      <button 
                        key={opt} 
                        type="button" 
                        onClick={() => setFormData(prev => ({ ...prev, [header]: opt }))} 
                        className={`flex-1 py-2 px-2 rounded-md text-sm font-bold border transition-all ${value === opt ? 'bg-pale-yellow text-charcoal border-pale-yellow shadow-md transform scale-105' : 'bg-charcoal/50 text-cream/70 border-charcoal hover:bg-charcoal/80'}`}
                      >
                        {opt}
                      </button>
                  ))}
              </div>
          );
      }

      if (lowerHeader.includes('(vac)') || lowerHeader.includes('(vdc)') || (lowerHeader.includes('battery') && !lowerHeader.includes('installed'))) {
          return <input type="number" step="any" name={header} value={value} onChange={handleChange} className={inputClasses} placeholder="0.00" />;
      }

      return (
        <div className="relative">
            <input 
                type="text" 
                name={header} 
                value={value} 
                onChange={handleChange} 
                className={`${inputClasses} ${hasError ? 'border-red-500 ring-2 ring-red-500 bg-red-900/10' : ''}`} 
                placeholder={header} 
            />
            {hasError && <p className="text-red-400 text-[10px] absolute -bottom-4 left-0 font-bold">{workOrderError}</p>}
        </div>
      );
  };

  if (loadingHeaders) return <div className="bg-teal p-12 rounded-lg shadow-xl border border-charcoal/20 flex flex-col items-center justify-center"><LoadingSpinner /><p className="mt-4 text-cream/70">Loading fields...</p></div>;
  if (headerError) return <div className="bg-teal p-6 rounded-lg shadow-xl border border-charcoal/20"><div className="flex flex-col items-center justify-center p-8 bg-red-500/10 border border-red-500 text-red-300 rounded-lg"><ErrorIcon /><h3 className="text-xl font-semibold mt-4">Error</h3><p>{headerError}</p><button onClick={onCancel} className="mt-4 px-4 py-2 bg-charcoal rounded text-white">Go Back</button></div></div>;

  const plantKey = headers.find(h => normalize(h) === 'plant');
  const selectedPlantValue = plantKey ? formData[plantKey] : '';
  const hiddenForPlant = (HIDDEN_FIELDS_MAP[selectedPlantValue] || []).map(normalize);

  const visibleHeaders = headers.filter(h => !hiddenForPlant.includes(normalize(h)));
  const itemsPerPage = Math.ceil(visibleHeaders.length / totalSteps);
  const currentHeaders = visibleHeaders.slice((currentStep - 1) * itemsPerPage, currentStep * itemsPerPage);

  const canGoNextOrSave = !workOrderError;

  return (
    <div className="bg-teal p-6 rounded-lg shadow-xl border border-charcoal/20 flex flex-col min-h-[500px]">
      <div className="mb-6">
          <div className="flex justify-between items-center mb-4"><h3 className="text-2xl font-semibold text-pale-yellow">Create PM AC450 Entry</h3><span className="text-sm text-cream/60">Page {currentStep} of {totalSteps}</span></div>
          <div className="w-full bg-charcoal rounded-full h-2.5"><div className="bg-pale-yellow h-2.5 rounded-full transition-all duration-300" style={{ width: `${(currentStep / totalSteps) * 100}%` }}></div></div>
      </div>
      <form onSubmit={handleSubmit} className="flex-1 flex flex-col justify-between">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-6 animate-fadeIn">
            {currentHeaders.map((header) => (
                <div key={header} className={(header.toLowerCase().includes('remark') || header.toLowerCase().includes('pic')) ? "col-span-1 sm:col-span-2" : ""}>
                    <label className="block text-sm font-medium text-cream/90 mb-1">
                        {header}
                        {(header === headers[0] || (normalize(header).includes('work') && normalize(header).includes('order'))) && workOrderError && (
                            <span className="text-red-400 ml-2 text-xs">(Duplicate)</span>
                        )}
                    </label>
                    {renderField(header)}
                </div>
            ))}
        </div>
        
        <div className="pt-8 mt-8 border-t border-charcoal/30 flex flex-col gap-3">
             {!isConfirming ? (
                 <div className="flex gap-3">
                    <button type="button" onClick={handleBack} className="flex-1 py-3 px-4 border border-charcoal rounded-md text-cream hover:bg-charcoal/30 transition-colors">
                        {currentStep === 1 ? 'Cancel' : 'Back'}
                    </button>
                    <button 
                        type={currentStep < totalSteps ? "button" : "submit"} 
                        onClick={currentStep < totalSteps ? handleNext : undefined} 
                        disabled={isSubmitting || !canGoNextOrSave} 
                        className={`flex-1 flex justify-center items-center py-3 px-4 rounded-md shadow-sm font-medium text-charcoal transition-all ${!canGoNextOrSave ? 'bg-charcoal/40 text-cream/30 cursor-not-allowed border-red-500/50' : 'bg-pale-yellow hover:opacity-90'}`}
                    >
                        {currentStep < totalSteps ? 'Next' : 'Review & Save'}
                    </button>
                 </div>
             ) : (
                 <div className="animate-fadeIn bg-charcoal/40 p-4 rounded-lg border border-pale-yellow/30">
                     <div className="flex gap-3">
                         <button type="button" onClick={() => setIsConfirming(false)} className="flex-1 py-3 px-4 border border-charcoal rounded-md text-cream hover:bg-charcoal/30 transition-colors">
                            Cancel
                         </button>
                         <button 
                            type="submit" 
                            disabled={isSubmitting || !canGoNextOrSave} 
                            className={`flex-1 flex justify-center items-center py-3 px-4 rounded-md shadow-sm font-medium text-charcoal transition-all ${!canGoNextOrSave ? 'bg-charcoal/40 text-cream/30 cursor-not-allowed' : 'bg-pale-yellow hover:opacity-90'}`}
                         >
                            {isSubmitting ? <LoadingSpinner size="h-5 w-5" /> : 'Save'}
                         </button>
                     </div>
                 </div>
             )}
        </div>
      </form>
      {submitStatus === 'success' && <div className="mt-4 flex items-center p-3 bg-pale-yellow/10 border border-pale-yellow text-pale-yellow rounded-lg animate-fadeIn"><SuccessIcon className="h-5 w-5 mr-2" /><span>Record saved successfully!</span></div>}
      {submitStatus === 'error' && <div className="mt-4 flex items-center p-3 bg-red-500/10 border border-red-500 text-red-300 rounded-lg animate-fadeIn"><ErrorIcon className="h-5 w-5 mr-2" /><span>{errorMessage}</span></div>}
    </div>
  );
};

export default CreatePmAc450Form;
