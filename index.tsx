
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  LineChart, Line, PieChart, Pie, Cell, AreaChart, Area, Legend
} from 'recharts';
import { 
  LayoutDashboard, 
  PlusCircle, 
  History, 
  Settings, 
  User as UserIcon, 
  AlertTriangle, 
  CheckCircle, 
  Clock, 
  Download,
  Filter,
  Search,
  ChevronRight,
  TrendingUp,
  Award,
  Trash2,
  Edit2,
  Lock,
  LogOut,
  UserPlus,
  Power,
  X,
  Camera,
  Upload,
  Zap,
  BookOpen,
  Eye,
  Key,
  ShieldCheck,
  UserCircle,
  Trophy,
  Users,
  Calendar,
  FileText,
  ChevronDown,
  Mail,
  Phone,
  MapPin,
  Briefcase,
  Fingerprint,
  Bell,
  CalendarClock,
  Check,
  FileSpreadsheet,
  Image as ImageIcon,
  RotateCw,
  Database,
  Wifi,
  WifiOff
} from 'lucide-react';

// Import Supabase service
import { supabaseService } from './supabaseClient';

// --- Types ---

type Severity = 'Minor' | 'Moderate' | 'Major' | 'Critical';
type EntryType = 'Positive' | 'Negative' | 'Attendance';
type UserRole = 'admin' | 'supervisor';
type PerformanceRange = 'Daily' | 'Weekly' | 'Monthly' | 'Yearly' | 'Custom';
type BulkType = 'Staff' | 'Category' | 'User';
type RecurrenceType = 'once' | 'daily' | 'weekly' | 'monthly';

interface AppUser {
  id: string;
  username: string;
  role: UserRole;
  password?: string;
  fullName: string;
  designation: string;
  phone: string;
  email: string;
  address: string;
  imageUrl?: string;
}

interface Category {
  id: string;
  name: string;
  type: EntryType;
  defaultSeverity: Severity;
  isActive: boolean;
}

interface Employee {
  id: string;
  name: string;
  shift: string;
  trainingRequired?: boolean;
}

interface IncidentRecord {
  id: string;
  timestamp: string; // Event Date (YYYY-MM-DD)
  logDate: string;   // When it was recorded
  shift: string;
  employeeId: string;
  type: EntryType;
  categoryId: string;
  description: string;
  severity: Severity;
  score: number;
  timeImpact: number; 
  supervisor: string;
  isApproved: boolean;
  evidenceBase64?: string;
}

interface Reminder {
  id: string;
  title: string;
  description: string;
  targetDate: string; // ISO string
  isCompleted: boolean;
  createdAt: string;
  createdBy: string;
  relatedIncidentId?: string;
  recurrence: RecurrenceType;
  daysOfWeek?: number[]; // 0-6 (Sun-Sat)
}

// --- Constants ---

const DAYS_OF_WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const DEFAULT_SEVERITY_SCORES: Record<Severity, number> = {
  Minor: 1,
  Moderate: 3,
  Major: 5,
  Critical: 10
};

const DEFAULT_CATEGORIES: Category[] = [
  { id: 'n1', name: 'Bag jam', type: 'Negative', defaultSeverity: 'Moderate', isActive: true },
  { id: 'n2', name: 'Wrong bag dispatch', type: 'Negative', defaultSeverity: 'Major', isActive: true },
  { id: 'n8', name: 'Quality check failure', type: 'Negative', defaultSeverity: 'Critical', isActive: true },
  { id: 'p1', name: 'Prevented equipment issue', type: 'Positive', defaultSeverity: 'Major', isActive: true },
  { id: 'p5', name: 'Zero-error shift', type: 'Positive', defaultSeverity: 'Moderate', isActive: true },
  { id: 'a1', name: 'Late arrival', type: 'Attendance', defaultSeverity: 'Minor', isActive: true },
];

const DEFAULT_EMPLOYEES: Employee[] = [
  { id: 'emp-1', name: 'John Smith', shift: 'Morning', trainingRequired: false },
  { id: 'emp-2', name: 'Sarah Johnson', shift: 'Afternoon', trainingRequired: false },
  { id: 'emp-3', name: 'Mike Davis', shift: 'Night', trainingRequired: false },
  { id: 'emp-4', name: 'Lisa Wilson', shift: 'Morning', trainingRequired: true },
  { id: 'emp-5', name: 'Robert Brown', shift: 'Afternoon', trainingRequired: false },
  { id: 'emp-6', name: 'Emily Chen', shift: 'Night', trainingRequired: false },
  { id: 'emp-7', name: 'David Miller', shift: 'Morning', trainingRequired: true },
  { id: 'emp-8', name: 'Jennifer Taylor', shift: 'Afternoon', trainingRequired: false },
];

const DEFAULT_USERS: AppUser[] = [
  { 
    id: 'USR-001', 
    username: 'admin', 
    role: 'admin', 
    password: 'admin123',
    fullName: 'System Administrator',
    designation: 'Operations Manager',
    phone: '+1 (555) 012-3456',
    email: 'admin@cementpack.pro',
    address: '123 Industrial Way, Sector 4, Plant City',
    imageUrl: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=400&h=400&fit=crop'
  }
];

// --- Helper Components ---

const Card: React.FC<{ children?: React.ReactNode; className?: string }> = ({ children, className = "" }) => (
  <div className={`bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden ${className}`}>
    {children}
  </div>
);

const Badge: React.FC<{ children?: React.ReactNode; variant?: string; className?: string }> = ({ children, variant = 'default', className = '' }) => {
  const styles: Record<string, string> = {
    default: 'bg-slate-100 text-slate-700',
    success: 'bg-emerald-100 text-emerald-700',
    warning: 'bg-amber-100 text-amber-700',
    danger: 'bg-rose-100 text-rose-700',
    info: 'bg-blue-100 text-blue-700',
  };
  return (
    <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${styles[variant] || styles.default} ${className}`}>
      {children}
    </span>
  );
};

const Modal = ({ isOpen, onClose, title, children }: { isOpen: boolean, onClose: () => void, title: string, children?: React.ReactNode }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200 text-left">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between p-6 border-b border-slate-100 bg-slate-50/50">
          <h3 className="text-xl font-bold text-slate-900">{title}</h3>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-colors"><X size={20} /></button>
        </div>
        <div className="p-6 max-h-[80vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};

const CameraCaptureModal = ({ isOpen, onClose, onCapture }: { isOpen: boolean, onClose: () => void, onCapture: (base64: string) => void }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);

  useEffect(() => {
    if (isOpen) {
      navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } })
        .then(s => {
          setStream(s);
          if (videoRef.current) videoRef.current.srcObject = s;
        })
        .catch(err => {
          console.error("Error accessing camera:", err);
          alert("Could not access camera. Please check permissions.");
          onClose();
        });
    } else {
      stopStream();
    }
    return () => stopStream();
  }, [isOpen]);

  const stopStream = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
  };

  const capture = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0);
        onCapture(canvas.toDataURL('image/jpeg'));
      }
    }
  };

  if (!isOpen) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Capture Profile Photo">
      <div className="space-y-4">
        <div className="relative aspect-square rounded-2xl overflow-hidden bg-black flex items-center justify-center">
          <video 
            ref={videoRef} 
            autoPlay 
            playsInline 
            className="h-full w-full object-cover" 
            style={{ transform: 'scaleX(-1)' }} 
          />
        </div>
        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 py-3 bg-slate-100 text-slate-600 rounded-xl font-bold">Cancel</button>
          <button onClick={capture} className="flex-1 py-3 bg-blue-600 text-white rounded-xl font-bold flex items-center justify-center gap-2">
            <Camera size={20} /> Take Photo
          </button>
        </div>
      </div>
    </Modal>
  );
};

// --- App Component ---

const App = () => {
  const [currentUser, setCurrentUser] = useState<AppUser | null>(() => {
    const saved = localStorage.getItem('cp_auth');
    return saved ? JSON.parse(saved) : null;
  });

  const [users, setUsers] = useState<AppUser[]>(() => {
    const saved = localStorage.getItem('cp_users');
    return saved ? JSON.parse(saved) : DEFAULT_USERS;
  });

  const [view, setView] = useState<'dashboard' | 'form' | 'history' | 'admin' | 'profile' | 'performance' | 'reminders'>('dashboard');
  const [incidents, setIncidents] = useState<IncidentRecord[]>(() => {
    const saved = localStorage.getItem('cp_incidents');
    return saved ? JSON.parse(saved) : [];
  });
  const [reminders, setReminders] = useState<Reminder[]>(() => {
    const saved = localStorage.getItem('cp_reminders');
    return saved ? JSON.parse(saved) : [];
  });
  const [employees, setEmployees] = useState<Employee[]>(() => {
    const saved = localStorage.getItem('cp_employees');
    return saved ? JSON.parse(saved) : DEFAULT_EMPLOYEES;
  });
  const [categories, setCategories] = useState<Category[]>(() => {
    const saved = localStorage.getItem('cp_categories');
    return saved ? JSON.parse(saved) : DEFAULT_CATEGORIES;
  });
  const [severityScores, setSeverityScores] = useState<Record<Severity, number>>(() => {
    const saved = localStorage.getItem('cp_scores');
    return saved ? JSON.parse(saved) : DEFAULT_SEVERITY_SCORES;
  });

  const [modalType, setModalType] = useState<'category' | 'employee' | 'user' | 'bulk' | 'reminder' | 'camera' | null>(null);
  const [bulkImportType, setBulkImportType] = useState<BulkType>('Staff');
  const [editingItem, setEditingItem] = useState<any>(null);

  // States for the Global Reminder Modal
  const [remRecurrence, setRemRecurrence] = useState<RecurrenceType>('once');
  const [remSelectedDays, setRemSelectedDays] = useState<number[]>([]);
  
  // Supabase connection state
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  
  // Load data from Supabase on app start
  useEffect(() => {
    const loadDataFromSupabase = async () => {
      try {
        setIsLoading(true);
        setDataError(null);
        
        // Load all data in parallel
        const [
          usersData,
          incidentsData,
          remindersData,
          employeesData,
          categoriesData,
          scoresData,
          currentUserData
        ] = await Promise.all([
          supabaseService.getUsers(),
          supabaseService.getIncidents(),
          supabaseService.getReminders(),
          supabaseService.getEmployees(),
          supabaseService.getCategories(),
          supabaseService.getSeverityScores(),
          supabaseService.getCurrentUser()
        ]);

        // Update state with Supabase data, or use defaults if Supabase is empty
        if (usersData.length > 0) setUsers(usersData);
        if (incidentsData.length > 0) setIncidents(incidentsData as IncidentRecord[]);
        if (remindersData.length > 0) setReminders(remindersData as Reminder[]);
        if (employeesData.length > 0) setEmployees(employeesData);
        else setEmployees(DEFAULT_EMPLOYEES); // Use defaults if Supabase is empty
        if (categoriesData.length > 0) setCategories(categoriesData);
        else setCategories(DEFAULT_CATEGORIES); // Use defaults if Supabase is empty
        
        // Save defaults to Supabase if they were used
        if (employeesData.length === 0) {
          setTimeout(() => supabaseService.saveEmployees(DEFAULT_EMPLOYEES), 100);
        }
        if (categoriesData.length === 0) {
          setTimeout(() => supabaseService.saveCategories(DEFAULT_CATEGORIES), 100);
        }
        
        if (scoresData) {
          setSeverityScores({
            Minor: scoresData.Minor,
            Moderate: scoresData.Moderate,
            Major: scoresData.Major,
            Critical: scoresData.Critical
          });
        } else {
          // Use default severity scores if none found in database
          setSeverityScores(DEFAULT_SEVERITY_SCORES);
        }
        
        if (currentUserData) {
          setCurrentUser(currentUserData);
        }
        
        setIsDataLoaded(true);
      } catch (error) {
        console.error('Error loading data from Supabase:', error);
        setDataError('Failed to load data from database. Using local storage.');
        // Continue with localStorage data if Supabase fails
        setIsDataLoaded(true);
      } finally {
        setIsLoading(false);
      }
    };

    loadDataFromSupabase();
  }, []);

  // Save data to Supabase when state changes (with debounce)
  useEffect(() => {
    if (!isDataLoaded) return; // Don't save during initial load
    
    const saveDataToSupabase = async () => {
      try {
        // Save all data in parallel
        await Promise.all([
          supabaseService.saveUsers(users),
          supabaseService.saveIncidents(incidents),
          supabaseService.saveReminders(reminders),
          supabaseService.saveEmployees(employees),
          supabaseService.saveCategories(categories),
          supabaseService.saveSeverityScores({
            Minor: severityScores.Minor,
            Moderate: severityScores.Moderate,
            Major: severityScores.Major,
            Critical: severityScores.Critical
          }),
          supabaseService.saveCurrentUser(currentUser)
        ]);
      } catch (error) {
        console.error('Error saving data to Supabase:', error);
        // Continue with localStorage if Supabase fails
      }
    };

    const timeoutId = setTimeout(saveDataToSupabase, 1000); // 1 second debounce
    return () => clearTimeout(timeoutId);
  }, [users, incidents, reminders, employees, categories, severityScores, currentUser, isDataLoaded]);

  useEffect(() => {
    localStorage.setItem('cp_auth', JSON.stringify(currentUser));
    localStorage.setItem('cp_users', JSON.stringify(users));
    localStorage.setItem('cp_incidents', JSON.stringify(incidents));
    localStorage.setItem('cp_reminders', JSON.stringify(reminders));
    localStorage.setItem('cp_employees', JSON.stringify(employees));
    localStorage.setItem('cp_categories', JSON.stringify(categories));
    localStorage.setItem('cp_scores', JSON.stringify(severityScores));
  }, [currentUser, users, incidents, reminders, employees, categories, severityScores]);

  // Handle reminder modal initialization when editing
  useEffect(() => {
    if (modalType === 'reminder' && editingItem) {
      setRemRecurrence(editingItem.recurrence || 'once');
      setRemSelectedDays(editingItem.daysOfWeek || []);
    } else if (modalType === 'reminder') {
      setRemRecurrence('once');
      setRemSelectedDays([]);
    }
  }, [modalType, editingItem]);

  // --- Calculations & Analytics ---

  const analytics = useMemo(() => {
    const now = new Date();
    const last24h = incidents.filter(i => {
      const diff = now.getTime() - new Date(i.logDate).getTime();
      return diff < 86400000;
    });

    const activeReminders = reminders.filter(r => !r.isCompleted && r.createdBy === currentUser?.username);
    const dueSoonReminders = activeReminders.filter(r => {
      const target = new Date(r.targetDate);
      return target.getTime() - now.getTime() < 3600000 && target.getTime() > now.getTime(); // Due in next 1 hour
    });
    const overdueReminders = activeReminders.filter(r => new Date(r.targetDate) < now);

    const alerts = categories.map(cat => {
      const count = last24h.filter(i => i.categoryId === cat.id).length;
      return count >= 3 ? { catName: cat.name, count } : null;
    }).filter(Boolean);

    const shiftData = ['Morning', 'Afternoon', 'Night'].map(s => {
      const shiftIncs = incidents.filter(i => i.shift === s);
      const pos = shiftIncs.filter(i => i.type === 'Positive').length;
      const neg = shiftIncs.filter(i => i.type === 'Negative').length;
      const score = shiftIncs.reduce((acc, curr) => curr.type === 'Positive' ? acc + curr.score : acc - curr.score, 0);
      return { name: s, positive: pos, negative: neg, totalScore: score };
    });

    const empStats = employees.map(emp => {
      const empIncs = incidents.filter(i => i.employeeId === emp.id).sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      
      const posScore = empIncs.filter(i => i.type === 'Positive').reduce((sum, i) => sum + i.score, 0);
      const negScore = empIncs.filter(i => i.type === 'Negative').reduce((sum, i) => sum + i.score, 0);
      const attPenalty = empIncs.filter(i => i.type === 'Attendance').reduce((sum, i) => sum + i.score, 0);
      const netScore = posScore - negScore - attPenalty;

      const lastNeg = empIncs.find(i => i.type === 'Negative' || i.type === 'Attendance');
      const streakDays = lastNeg 
        ? Math.floor((now.getTime() - new Date(lastNeg.timestamp).getTime()) / 86400000)
        : (empIncs.length > 0 ? Math.floor((now.getTime() - new Date(empIncs[empIncs.length - 1].timestamp).getTime()) / 86400000) : 0);
      
      const qcFailures = empIncs.filter(i => i.categoryId === 'n8').length; 
      return { ...emp, streakDays, qcFailures, trainingFlag: qcFailures >= 2, netScore, posScore, negScore, attPenalty };
    }).sort((a, b) => b.netScore - a.netScore);

    const userIncs = incidents.filter(i => i.supervisor === currentUser?.username);
    const posCount = userIncs.filter(i => i.type === 'Positive').length;
    const negCount = userIncs.filter(i => i.type === 'Negative').length;
    const quotaReached = posCount >= negCount && posCount > 0;

    return { alerts, shiftData, empStats, quota: { pos: posCount, neg: negCount, quotaReached }, dueSoonReminders, overdueReminders, activeReminders };
  }, [incidents, categories, employees, reminders, currentUser]);

  // --- Loading & Error Handling ---

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading data from Supabase...</p>
        </div>
      </div>
    );
  }

  if (dataError) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-xl shadow-lg p-8 max-w-md w-full text-center">
          <WifiOff className="h-16 w-16 text-rose-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-slate-900 mb-2">Connection Error</h2>
          <p className="text-slate-600 mb-6">{dataError}</p>
          <button 
            onClick={() => window.location.reload()}
            className="bg-blue-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-blue-700 transition-colors"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  // --- Handlers ---

  const handleLogin = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const user = users.find(u => u.username === fd.get('username') && u.password === fd.get('password'));
    if (user) {
      setCurrentUser(user);
      setView('dashboard');
    }
    else alert('Invalid credentials. Hint: admin / admin123');
  };

  const handleBulkImport = (e: React.ChangeEvent<HTMLInputElement>, type: BulkType) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      const rows = text.split('\n').filter(line => line.trim().length > 0);
      const header = rows[0].split(',').map(h => h.trim().toLowerCase());
      const dataRows = rows.slice(1);

      if (type === 'Staff') {
        const newEmps = dataRows.map(r => {
          const cells = r.split(',').map(s => s.trim());
          const id = cells[header.indexOf('id')];
          const name = cells[header.indexOf('name')];
          const shift = cells[header.indexOf('shift')] || 'Morning';
          if (!id || !name) return null;
          return { id, name, shift };
        }).filter(Boolean) as Employee[];
        setEmployees(prev => {
          const existingIds = new Set(prev.map(e => e.id));
          const filtered = newEmps.filter(e => !existingIds.has(e.id));
          return [...prev, ...filtered];
        });
        alert(`Staff Import: Added ${newEmps.length} entries.`);
      } else if (type === 'Category') {
        const newCats = dataRows.map(r => {
          const cells = r.split(',').map(s => s.trim());
          const id = cells[header.indexOf('id')] || `CAT-${Date.now()}-${Math.random()}`;
          const name = cells[header.indexOf('name')];
          const typeVal = cells[header.indexOf('type')] as EntryType;
          const severity = cells[header.indexOf('defaultseverity')] as Severity;
          const isActive = cells[header.indexOf('isactive')]?.toLowerCase() !== 'false';
          if (!name) return null;
          return { id, name, type: typeVal, defaultSeverity: severity, isActive };
        }).filter(Boolean) as Category[];
        setCategories(prev => {
          const existingIds = new Set(prev.map(c => c.id));
          const filtered = newCats.filter(c => !existingIds.has(c.id));
          return [...prev, ...filtered];
        });
        alert(`Category Import: Added ${newCats.length} entries.`);
      } else if (type === 'User') {
        const newUsers = dataRows.map(r => {
          const cells = r.split(',').map(s => s.trim());
          const id = cells[header.indexOf('id')] || `USR-${Date.now()}`;
          const username = cells[header.indexOf('username')];
          const role = (cells[header.indexOf('role')] || 'supervisor') as UserRole;
          const fullName = cells[header.indexOf('fullname')] || username;
          const designation = cells[header.indexOf('designation')] || 'Staff';
          if (!username) return null;
          return { 
            id, username, role, fullName, designation, 
            password: 'Password@123', phone: '', email: '', address: '' 
          } as AppUser;
        }).filter(Boolean) as AppUser[];
        setUsers(prev => {
          const existingUsernames = new Set(prev.map(u => u.username));
          const filtered = newUsers.filter(u => !existingUsernames.has(u.username));
          return [...prev, ...filtered];
        });
        alert(`User Import: Added ${newUsers.length} entries with default passwords.`);
      }
      setModalType(null);
    };
    reader.readAsText(file);
  };

  const handleDeleteCategory = (id: string) => {
    const isUsed = incidents.some(i => i.categoryId === id);
    if (isUsed) {
      alert("This category is associated with existing incident records and cannot be deleted.");
      return;
    }
    if (confirm("Are you sure you want to permanently delete this category?")) {
      setCategories(categories.filter(c => c.id !== id));
    }
  };

  const handleResetPassword = (userId: string) => {
    if (confirm("Reset password for this user to 'Password@123'?")) {
      setUsers(users.map(u => u.id === userId ? { ...u, password: 'Password@123' } : u));
      alert("Password has been reset.");
    }
  };

  const exportToCSV = (data: any[], filename: string) => {
    if (!data || data.length === 0) return;
    const headers = Object.keys(data[0]).filter(k => k !== 'imageUrl' && k !== 'password');
    const csvRows = [
      headers.join(','),
      ...data.map(row => headers.map(fieldName => JSON.stringify(row[fieldName] || '')).join(','))
    ];
    const csvString = csvRows.join('\n');
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleUpdateProfileImage = (dataUrl: string) => {
    if (currentUser) {
      const updatedUser = { ...currentUser, imageUrl: dataUrl } as AppUser;
      setCurrentUser(updatedUser);
      setUsers(users.map(u => u.id === currentUser.id ? updatedUser : u));
      setModalType(null);
    }
  };

  // --- Sub-Views ---

  const RemindersView = () => {
    const userReminders = reminders.filter(r => r.createdBy === currentUser?.username);
    const sortedReminders = [...userReminders].sort((a, b) => new Date(a.targetDate).getTime() - new Date(b.targetDate).getTime());

    const handleToggleComplete = (id: string) => {
      setReminders(reminders.map(r => r.id === id ? { ...r, isCompleted: !r.isCompleted } : r));
    };

    const handleDeleteReminder = (id: string) => {
      if (confirm("Delete this reminder?")) {
        setReminders(reminders.filter(r => r.id !== id));
      }
    };

    return (
      <div className="space-y-6 animate-in fade-in">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="text-left">
            <h2 className="text-2xl font-black text-slate-900">Task Reminders</h2>
            <p className="text-sm text-slate-500 font-medium">Manage your personal and plant follow-ups</p>
          </div>
          <button 
            onClick={() => { setEditingItem(null); setModalType('reminder'); }}
            className="flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-2xl font-bold shadow-lg shadow-blue-100 hover:bg-blue-700 transition-all active:scale-95"
          >
            <PlusCircle size={20} /> Create Reminder
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Card className="p-6 bg-rose-50 border-rose-100 md:col-span-full lg:col-span-1 h-fit">
            <h3 className="font-black text-rose-700 uppercase text-xs tracking-widest mb-4 flex items-center gap-2 text-left">
              <AlertTriangle size={16} /> Urgent & Overdue
            </h3>
            <div className="space-y-3">
              {analytics.overdueReminders.length === 0 && <p className="text-xs italic text-rose-400">No overdue tasks. Good job!</p>}
              {analytics.overdueReminders.map(r => (
                <div key={r.id} className="p-4 bg-white rounded-xl border border-rose-200 shadow-sm flex items-start gap-3 text-left">
                  <div className="shrink-0 mt-1"><Clock size={16} className="text-rose-500" /></div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-slate-900 truncate">{r.title}</p>
                    <p className="text-[10px] font-black text-rose-500 uppercase">{new Date(r.targetDate).toLocaleString()}</p>
                    <div className="mt-3 flex gap-2">
                      <button onClick={() => handleToggleComplete(r.id)} className="text-[10px] font-bold bg-emerald-100 text-emerald-700 px-2 py-1 rounded">Mark Done</button>
                      <button onClick={() => handleDeleteReminder(r.id)} className="text-[10px] font-bold bg-slate-100 text-slate-500 px-2 py-1 rounded">Dismiss</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <div className="md:col-span-1 lg:col-span-2 space-y-4">
            <div className="flex items-center gap-2 px-2">
              <CalendarClock size={18} className="text-blue-600" />
              <h3 className="font-bold text-slate-900">All Reminders</h3>
            </div>
            {sortedReminders.length === 0 && (
              <div className="py-20 flex flex-col items-center justify-center text-slate-300">
                <Bell size={48} className="mb-4 opacity-20" />
                <p className="italic">You haven't set any reminders yet.</p>
              </div>
            )}
            <div className="grid grid-cols-1 gap-4">
              {sortedReminders.filter(r => !r.isCompleted).map(r => (
                <Card key={r.id} className="p-4 hover:border-blue-200 transition-all flex items-center gap-4 group">
                  <div className="p-3 bg-blue-50 rounded-xl text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                    {r.recurrence !== 'once' ? <RotateCw size={20} /> : <Calendar size={20} />}
                  </div>
                  <div className="flex-1 min-w-0 text-left">
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-slate-900">{r.title}</p>
                      {r.recurrence !== 'once' && (
                        <Badge variant="info" className="!text-[8px] px-1.5 py-0">
                          {r.recurrence === 'weekly' && r.daysOfWeek 
                            ? `Repeat: ${r.daysOfWeek.map(d => DAYS_OF_WEEK[d]).join(', ')}`
                            : `Repeat: ${r.recurrence}`}
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 line-clamp-1">{r.description}</p>
                    <p className="text-[10px] font-black text-slate-400 uppercase mt-1">Due: {new Date(r.targetDate).toLocaleString()}</p>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => { setEditingItem(r); setModalType('reminder'); }} className="p-2.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all" title="Edit"><Edit2 size={18} /></button>
                    <button onClick={() => handleToggleComplete(r.id)} className="p-2.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-xl transition-all" title="Complete"><Check size={20} /></button>
                    <button onClick={() => handleDeleteReminder(r.id)} className="p-2.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all" title="Delete"><Trash2 size={20} /></button>
                  </div>
                </Card>
              ))}
              
              {/* Completed Section */}
              {sortedReminders.some(r => r.isCompleted) && (
                <div className="pt-8 opacity-60">
                  <h4 className="px-2 text-xs font-black text-slate-400 uppercase tracking-widest mb-4 text-left">Completed Tasks</h4>
                  <div className="space-y-3">
                    {sortedReminders.filter(r => r.isCompleted).map(r => (
                      <div key={r.id} className="flex items-center gap-4 p-3 bg-slate-50 rounded-xl border border-dashed border-slate-200 grayscale">
                        <CheckCircle size={18} className="text-emerald-500" />
                        <div className="flex-1 text-left">
                          <p className="text-sm font-bold text-slate-500 line-through">{r.title}</p>
                        </div>
                        <button onClick={() => handleToggleComplete(r.id)} className="text-[10px] font-bold text-blue-600">Restore</button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const PerformanceView = () => {
    const [searchInput, setSearchInput] = useState('');
    const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [range, setRange] = useState<PerformanceRange>('Monthly');
    const [customDates, setCustomDates] = useState({ start: '', end: '' });
    const [isAllUsers, setIsAllUsers] = useState(false);
    const staffInputRef = useRef<HTMLInputElement>(null);

    const filteredRecords = useMemo(() => {
      let filtered = incidents;
      
      // Filter by Staff ID or All
      if (!isAllUsers && selectedEmployee) {
        filtered = filtered.filter(i => i.employeeId.toLowerCase() === selectedEmployee.id.toLowerCase());
      }

      // Filter by Date Range
      const now = new Date();
      filtered = filtered.filter(i => {
        const iDate = new Date(i.timestamp);
        if (range === 'Daily') {
          return i.timestamp === now.toISOString().split('T')[0];
        } else if (range === 'Weekly') {
          const sevenDaysAgo = new Date();
          sevenDaysAgo.setDate(now.getDate() - 7);
          return iDate >= sevenDaysAgo;
        } else if (range === 'Monthly') {
          const thirtyDaysAgo = new Date();
          thirtyDaysAgo.setDate(now.getDate() - 30);
          return iDate >= thirtyDaysAgo;
        } else if (range === 'Yearly') {
          const yearAgo = new Date();
          yearAgo.setFullYear(now.getFullYear() - 1);
          return iDate >= yearAgo;
        } else if (range === 'Custom' && customDates.start && customDates.end) {
          return iDate >= new Date(customDates.start) && iDate <= new Date(customDates.end);
        }
        return true;
      });

      return filtered;
    }, [incidents, selectedEmployee, range, customDates, isAllUsers]);

    const performanceSummary = useMemo(() => {
      const pos = filteredRecords.filter(r => r.type === 'Positive').reduce((s, r) => s + r.score, 0);
      const neg = filteredRecords.filter(r => r.type === 'Negative').reduce((s, r) => s + r.score, 0);
      const att = filteredRecords.filter(r => r.type === 'Attendance').reduce((s, r) => s + r.score, 0);
      return { pos, neg, att, net: pos - neg - att };
    }, [filteredRecords]);

    const handleExport = () => {
      const fileName = isAllUsers ? `All_Users_Report_${range}.csv` : selectedEmployee ? `Staff_${selectedEmployee.id}_Report_${range}.csv` : `Report_${range}.csv`;
      const exportData = filteredRecords.map(r => ({
        ID: r.id,
        Date: r.timestamp,
        Staff_ID: r.employeeId,
        Staff_Name: employees.find(e => e.id === r.employeeId)?.name || 'Unknown',
        Type: r.type,
        Category: categories.find(c => c.id === r.categoryId)?.name || 'Unknown',
        Severity: r.severity,
        Score: r.score,
        Supervisor: r.supervisor,
        Description: r.description
      }));
      exportToCSV(exportData, fileName);
    };

    return (
      <div className="space-y-6 animate-in fade-in">
        <div className="flex flex-col lg:flex-row gap-6 text-left">
          {/* Controls Side */}
          <Card className="p-6 lg:w-1/3 h-fit space-y-5">
            <h3 className="font-bold text-lg flex items-center gap-2"><Search size={18} className="text-blue-600" /> Report Parameters</h3>
            
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => setIsAllUsers(!isAllUsers)}
                  className={`flex-1 py-3 rounded-xl text-xs font-bold transition-all border-2 ${isAllUsers ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-400 border-slate-100 hover:border-blue-200'}`}
                >
                  {isAllUsers ? <CheckCircle size={14} className="inline mr-1" /> : <Users size={14} className="inline mr-1" />}
                  All Staff Data
                </button>
              </div>

              {!isAllUsers && (
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase mb-1">Lookup Staff ID</label>
                  <div className="relative">
                    <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                    <input 
                      type="text" 
                      placeholder="e.g. E101" 
                      value={selectedEmployee ? `${selectedEmployee.name} (${selectedEmployee.id})` : searchInput}
                      onChange={(e) => {setSearchInput(e.target.value); setSelectedEmployee(null); setIsDropdownOpen(true);}}
                      onFocus={() => setIsDropdownOpen(true)}
                      ref={staffInputRef}
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-100 bg-slate-50 outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    {selectedEmployee && <button type="button" onClick={() => {setSelectedEmployee(null); setSearchInput('');}} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"><X size={16} /></button>}
                  </div>
                  {isDropdownOpen && !selectedEmployee && (
                    <div 
                      className="absolute z-50 mt-1 bg-white border rounded-xl shadow-2xl max-h-48 overflow-y-auto" 
                      style={{ width: staffInputRef.current ? `${staffInputRef.current.offsetWidth}px` : 'auto' }}
                    >
                      {employees.filter(e => 
                        e.name.toLowerCase().includes(searchInput.toLowerCase()) || 
                        e.id.toLowerCase().includes(searchInput.toLowerCase())
                      ).map(emp => (
                        <button 
                          key={emp.id} type="button" 
                          className="w-full text-left p-3 hover:bg-slate-50 border-b flex justify-between"
                          onClick={() => {setSelectedEmployee(emp); setIsDropdownOpen(false); setSearchInput('');}}
                        >
                          <span className="font-bold">{emp.name}</span>
                          <span className="text-slate-400 text-xs">{emp.id} • {emp.shift}</span>
                        </button>
                      ))}
                      {employees.filter(e => 
                        e.name.toLowerCase().includes(searchInput.toLowerCase()) || 
                        e.id.toLowerCase().includes(searchInput.toLowerCase())
                      ).length === 0 && <p className="p-4 text-xs text-slate-400">No results found.</p>}
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase mb-1">Time Range</label>
                <div className="grid grid-cols-2 gap-2 max-w-xs">
                  {['Daily', 'Weekly', 'Monthly', 'Yearly', 'Custom'].map(r => (
                    <button 
                      key={r}
                      onClick={() => setRange(r as any)}
                      className={`w-full py-2 rounded-lg text-xs font-bold transition-all truncate ${range === r ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              {range === 'Custom' && (
                <div className="grid grid-cols-2 gap-3 animate-in slide-in-from-top-2">
                  <input type="date" value={customDates.start} onChange={e => setCustomDates({...customDates, start: e.target.value})} className="p-2 text-xs border rounded-xl" />
                  <input type="date" value={customDates.end} onChange={e => setCustomDates({...customDates, end: e.target.value})} className="p-2 text-xs border rounded-xl" />
                </div>
              )}

              <div className="pt-4 border-t space-y-3">
                <button 
                  onClick={handleExport}
                  disabled={filteredRecords.length === 0}
                  className="w-full flex items-center justify-center gap-2 py-4 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100 disabled:opacity-50 disabled:grayscale"
                >
                  <Download size={18} /> Export Results (CSV)
                </button>
                <p className="text-[10px] text-center text-slate-400 italic">Downloads filtered data based on active criteria above.</p>
              </div>
            </div>
          </Card>

          {/* Results Side */}
          <div className="lg:flex-1 space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card className="p-4 bg-emerald-50 border-emerald-100 text-emerald-700">
                <p className="text-[10px] font-black uppercase">Positive Pts</p>
                <p className="text-xl font-black">+{performanceSummary.pos}</p>
              </Card>
              <Card className="p-4 bg-rose-50 border-rose-100 text-rose-700">
                <p className="text-[10px] font-black uppercase">Negative Pts</p>
                <p className="text-xl font-black">-{performanceSummary.neg}</p>
              </Card>
              <Card className="p-4 bg-amber-50 border-amber-100 text-amber-700">
                <p className="text-[10px] font-black uppercase">Att. Penalty</p>
                <p className="text-xl font-black">-{performanceSummary.att}</p>
              </Card>
              <Card className={`p-4 border-2 ${performanceSummary.net >= 0 ? 'bg-blue-600 text-white border-blue-500 shadow-lg shadow-blue-100' : 'bg-rose-600 text-white border-rose-500 shadow-lg shadow-rose-100'}`}>
                <p className="text-[10px] font-black uppercase opacity-70">Net Score</p>
                <p className="text-xl font-black">{performanceSummary.net > 0 ? '+' : ''}{performanceSummary.net}</p>
              </Card>
            </div>

            <Card className="p-6 h-[500px] flex flex-col">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-bold flex items-center gap-2 text-slate-900"><FileText size={18} /> Found Records ({filteredRecords.length})</h3>
                {isAllUsers && <Badge variant="info">Consolidated View</Badge>}
              </div>
              <div className="flex-1 overflow-y-auto pr-2">
                <div className="space-y-3">
                  {filteredRecords.map(record => (
                    <div key={record.id} className="p-4 bg-slate-50 border border-slate-100 rounded-2xl group hover:border-blue-200 transition-all text-left">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <p className="font-bold text-slate-900">
                            {employees.find(e => e.id === record.employeeId)?.name || 'Unknown Staff'} 
                            <span className="text-[10px] text-slate-400 font-normal ml-2">ID: {record.employeeId}</span>
                          </p>
                          <p className="text-[10px] text-slate-400 uppercase font-black">{record.timestamp} • {record.shift} • By {record.supervisor}</p>
                        </div>
                        <Badge variant={record.type === 'Positive' ? 'success' : record.type === 'Negative' ? 'danger' : 'warning'}>
                          {record.score} pts
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-600 line-clamp-2">{record.description}</p>
                    </div>
                  ))}
                  {filteredRecords.length === 0 && (
                    <div className="py-20 flex flex-col items-center justify-center text-slate-300">
                      <Search size={48} className="mb-4 opacity-20" />
                      <p className="italic">No records match the current filter criteria.</p>
                    </div>
                  )}
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    );
  };

  const ProfileView = () => {
    const [passwords, setPasswords] = useState({ current: '', new: '', confirm: '' });
    const [profileData, setProfileData] = useState<Partial<AppUser>>(currentUser || {});
    const [isEditingProfile, setIsEditingProfile] = useState(false);
    
    const userLogs = incidents.filter(i => i.supervisor === currentUser?.username);
    const lastActivity = userLogs.length > 0 ? new Date(userLogs[0].logDate).toLocaleString() : 'No activity yet';

    const handlePasswordChange = (e: React.FormEvent) => {
      e.preventDefault();
      if (passwords.current !== currentUser?.password) {
        alert("Incorrect current password.");
        return;
      }
      if (passwords.new !== passwords.confirm) {
        alert("New passwords do not match.");
        return;
      }
      if (passwords.new.length < 6) {
        alert("Password must be at least 6 characters.");
        return;
      }
      
      const updatedUser = { ...currentUser, password: passwords.new } as AppUser;
      setUsers(users.map(u => u.id === currentUser?.id ? updatedUser : u));
      setCurrentUser(updatedUser);
      setPasswords({ current: '', new: '', confirm: '' });
      alert("Password updated successfully!");
    };

    const handleUpdateProfile = (e: React.FormEvent) => {
      e.preventDefault();
      const updatedUser = { ...currentUser, ...profileData } as AppUser;
      setUsers(users.map(u => u.id === currentUser?.id ? updatedUser : u));
      setCurrentUser(updatedUser);
      setIsEditingProfile(false);
      alert("Profile updated successfully!");
    };

    const ProfileField = ({ icon: Icon, label, value, field, type = "text" }: { icon: any, label: string, value: string, field: keyof AppUser, type?: string }) => (
      <div className="group text-left">
        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 block">{label}</label>
        <div className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-100 rounded-xl group-focus-within:border-blue-500 group-focus-within:bg-white transition-all">
          <Icon size={16} className="text-slate-400" />
          {isEditingProfile ? (
            <input 
              type={type} 
              className="bg-transparent w-full outline-none text-sm font-medium text-slate-700" 
              value={value} 
              onChange={e => setProfileData({ ...profileData, [field]: e.target.value })}
            />
          ) : (
            <p className="text-sm font-medium text-slate-700 truncate">{value || 'N/A'}</p>
          )}
        </div>
      </div>
    );

    return (
      <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Main Profile Identity */}
          <Card className="lg:col-span-1 p-0 bg-slate-900 border-none overflow-visible text-left">
            <div className="relative h-32 bg-gradient-to-br from-blue-600 to-indigo-700">
               <div className="absolute inset-0 opacity-20 pointer-events-none overflow-hidden">
                 <Zap size={200} className="absolute -right-10 -bottom-10 text-white" />
               </div>
            </div>
            <div className="px-8 pb-8 -mt-16 relative">
              <div className="relative group w-32 h-32 mb-4 mx-auto lg:mx-0">
                <img 
                  src={currentUser?.imageUrl || `https://ui-avatars.com/api/?name=${currentUser?.fullName}&background=random`} 
                  className="w-32 h-32 rounded-3xl border-4 border-slate-900 shadow-2xl object-cover"
                  alt="Avatar"
                />
                <div className="absolute inset-0 flex items-center justify-center bg-black/60 text-white rounded-3xl opacity-0 group-hover:opacity-100 transition-all gap-4">
                  <button 
                    onClick={() => setModalType('camera')}
                    className="p-2.5 hover:bg-white/20 rounded-full transition-colors"
                    title="Take Photo"
                  >
                    <Camera size={24} />
                  </button>
                  <label className="p-2.5 hover:bg-white/20 rounded-full transition-colors cursor-pointer" title="Upload File">
                    <ImageIcon size={24} />
                    <input type="file" className="hidden" onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const reader = new FileReader();
                        reader.onloadend = () => handleUpdateProfileImage(reader.result as string);
                        reader.readAsDataURL(file);
                      }
                    }} />
                  </label>
                </div>
              </div>
              <div className="text-center lg:text-left">
                <h3 className="text-2xl font-black text-white">{currentUser?.fullName}</h3>
                <p className="text-blue-400 font-bold text-sm">{currentUser?.designation}</p>
                <div className="mt-2 flex flex-wrap justify-center lg:justify-start gap-2">
                  <Badge variant="info" className="bg-blue-500/20 text-blue-400 border-none">{currentUser?.role}</Badge>
                  <Badge variant="default" className="bg-white/10 text-white/60 border-none">ID: {currentUser?.id}</Badge>
                </div>
              </div>

              <div className="mt-8 space-y-3">
                <div className="p-4 bg-white/5 rounded-2xl border border-white/5 hover:bg-white/10 transition-colors">
                  <p className="text-[10px] text-slate-400 uppercase font-black mb-1">Lifetime Productivity</p>
                  <div className="flex items-end justify-between">
                    <p className="text-2xl font-black text-white">{userLogs.length}</p>
                    <p className="text-[10px] text-emerald-400 font-bold mb-1">Total Logs</p>
                  </div>
                </div>
                <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
                  <p className="text-[10px] text-slate-400 uppercase font-black mb-1">Last Login</p>
                  <p className="text-xs font-bold text-white/80">{lastActivity}</p>
                </div>
              </div>

              <button 
                onClick={() => setCurrentUser(null)} 
                className="mt-8 w-full flex items-center justify-center gap-2 py-4 bg-rose-600/10 text-rose-500 rounded-2xl font-bold hover:bg-rose-600 hover:text-white transition-all shadow-lg"
              >
                <LogOut size={18} /> SIGN OUT
              </button>
            </div>
          </Card>

          {/* Detailed Info & Settings */}
          <div className="lg:col-span-2 space-y-8">
            <Card className="p-8">
              <div className="flex items-center justify-between mb-8">
                <h3 className="text-xl font-bold flex items-center gap-3 text-slate-900"><Fingerprint size={24} className="text-blue-600" /> Account Details</h3>
                <button 
                  onClick={() => {
                    if (isEditingProfile) handleUpdateProfile(new Event('submit') as any);
                    else setIsEditingProfile(true);
                  }}
                  className={`flex items-center gap-2 px-6 py-2 rounded-xl text-sm font-bold transition-all ${isEditingProfile ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                >
                  {isEditingProfile ? <><CheckCircle size={16} /> Save Changes</> : <><Edit2 size={16} /> Edit Profile</>}
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <ProfileField icon={UserCircle} label="Full Name" value={profileData.fullName || ''} field="fullName" />
                <ProfileField icon={Briefcase} label="Designation" value={profileData.designation || ''} field="designation" />
                <ProfileField icon={Mail} label="Email Address" value={profileData.email || ''} field="email" type="email" />
                <ProfileField icon={Phone} label="Phone Number" value={profileData.phone || ''} field="phone" type="tel" />
                <div className="md:col-span-2">
                  <ProfileField icon={MapPin} label="Home Address" value={profileData.address || ''} field="address" />
                </div>
              </div>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left">
              <Card className="p-8">
                <h3 className="text-lg font-bold mb-6 flex items-center gap-3 text-slate-900"><Key size={20} className="text-amber-500" /> Security Credentials</h3>
                <form onSubmit={handlePasswordChange} className="space-y-4">
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase mb-1">Current Key</label>
                    <input 
                      type="password" 
                      value={passwords.current}
                      onChange={e => setPasswords({...passwords, current: e.target.value})}
                      required 
                      className="w-full p-3 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" 
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase mb-1">New Key</label>
                    <input 
                      type="password" 
                      value={passwords.new}
                      onChange={e => setPasswords({...passwords, new: e.target.value})}
                      required 
                      className="w-full p-3 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" 
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase mb-1">Verify New Key</label>
                    <input 
                      type="password" 
                      value={passwords.confirm}
                      onChange={e => setPasswords({...passwords, confirm: e.target.value})}
                      required 
                      className="w-full p-3 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" 
                    />
                  </div>
                  <button type="submit" className="w-full bg-slate-900 text-white py-4 rounded-xl font-bold hover:bg-slate-800 transition-all active:scale-95 shadow-lg shadow-slate-200">Update Security Key</button>
                </form>
              </Card>

              <Card className="p-8">
                <h3 className="text-lg font-bold mb-6 flex items-center gap-3 text-slate-900"><BookOpen size={20} className="text-blue-500" /> System Activity Log</h3>
                <div className="space-y-3">
                  {userLogs.slice(0, 5).map(log => (
                    <div key={log.id} className="flex justify-between items-center p-3 bg-slate-50 rounded-xl border border-slate-100 group hover:border-blue-200 transition-all">
                      <div className="text-left">
                        <p className="text-xs font-bold text-slate-700">{employees.find(e => e.id === log.employeeId)?.name || 'Unknown Staff'}</p>
                        <p className="text-[10px] text-slate-400 uppercase font-black tracking-tighter">{log.type} • {log.timestamp}</p>
                      </div>
                      <Badge variant={log.type === 'Positive' ? 'success' : 'danger'}>{log.score} pts</Badge>
                    </div>
                  ))}
                  {userLogs.length === 0 && (
                    <div className="py-12 flex flex-col items-center justify-center text-slate-300 opacity-50">
                      <FileText size={40} className="mb-2" />
                      <p className="text-xs italic">No activity recorded by you.</p>
                    </div>
                  )}
                </div>
              </Card>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const DashboardView = () => {
    const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' } | null>(null);
    const [dateRange, setDateRange] = useState<'daily' | 'weekly' | 'monthly' | 'yearly' | 'all' | 'custom'>('all');
    const [customDateRange, setCustomDateRange] = useState({ start: '', end: '' });
    
    // Filter incidents based on date range
    const filteredIncidents = useMemo(() => {
      const now = new Date();
      let filtered = [...incidents];
      
      switch(dateRange) {
        case 'daily':
          const today = now.toISOString().split('T')[0];
          return filtered.filter(i => i.timestamp === today);
          
        case 'weekly':
          const weekAgo = new Date();
          weekAgo.setDate(now.getDate() - 7);
          return filtered.filter(i => new Date(i.timestamp) >= weekAgo);
          
        case 'monthly':
          const monthAgo = new Date();
          monthAgo.setMonth(now.getMonth() - 1);
          return filtered.filter(i => new Date(i.timestamp) >= monthAgo);
          
        case 'yearly':
          const yearAgo = new Date();
          yearAgo.setFullYear(now.getFullYear() - 1);
          return filtered.filter(i => new Date(i.timestamp) >= yearAgo);
          
        case 'custom':
          if (customDateRange.start && customDateRange.end) {
            const startDate = new Date(customDateRange.start);
            const endDate = new Date(customDateRange.end);
            return filtered.filter(i => {
              const incidentDate = new Date(i.timestamp);
              return incidentDate >= startDate && incidentDate <= endDate;
            });
          }
          return filtered;
          
        case 'all':
        default:
          return filtered;
      }
    }, [incidents, dateRange, customDateRange]);
    
    // Recalculate employee statistics based on filtered incidents
    const filteredAnalytics = useMemo(() => {
      const empStats = employees.map(emp => {
        const empIncidents = filteredIncidents.filter(i => i.employeeId === emp.id);
        
        const posScore = empIncidents
          .filter(i => i.type === 'Positive')
          .reduce((sum, i) => sum + i.score, 0);
          
        const negScore = empIncidents
          .filter(i => i.type === 'Negative')
          .reduce((sum, i) => sum + i.score, 0);
          
        const attPenalty = empIncidents
          .filter(i => i.type === 'Attendance')
          .reduce((sum, i) => sum + i.score, 0);
          
        const netScore = posScore - negScore - attPenalty;
        
        return {
          id: emp.id,
          name: emp.name,
          shift: emp.shift,
          posScore,
          negScore,
          attPenalty,
          netScore,
          trainingFlag: emp.trainingFlag,
          streakDays: emp.streakDays
        };
      }).filter(emp => emp.posScore + emp.negScore + emp.attPenalty > 0); // Only show employees with activity
      
      return { empStats };
    }, [filteredIncidents, employees]);
    
    const sortedEmpStats = useMemo(() => {
      let sortableItems = [...filteredAnalytics.empStats];
      if (sortConfig !== null) {
        sortableItems.sort((a, b) => {
          let aValue;
          let bValue;
          
          switch(sortConfig.key) {
            case 'employee':
              aValue = a.name.toLowerCase();
              bValue = b.name.toLowerCase();
              break;
            case 'positive':
              aValue = a.posScore;
              bValue = b.posScore;
              break;
            case 'negative':
              aValue = a.negScore;
              bValue = b.negScore;
              break;
            case 'attendance':
              aValue = a.attPenalty;
              bValue = b.attPenalty;
              break;
            case 'netScore':
              aValue = a.netScore;
              bValue = b.netScore;
              break;
            default:
              // For rank sorting, sort by net score
              aValue = a.netScore;
              bValue = b.netScore;
          }
          
          if (aValue < bValue) {
            return sortConfig.direction === 'asc' ? -1 : 1;
          }
          if (aValue > bValue) {
            return sortConfig.direction === 'asc' ? 1 : -1;
          }
          return 0;
        });
      }
      return sortableItems;
    }, [analytics.empStats, sortConfig]);
    
    // Calculate the rank based on net score regardless of current sort
    const rankedEmpStats = useMemo(() => {
      // Create a copy of filtered analytics data sorted by net score to determine ranks
      const netScoreSorted = [...filteredAnalytics.empStats].sort((a, b) => {
        if (a.netScore > b.netScore) return -1; // Higher scores first
        if (a.netScore < b.netScore) return 1;
        return 0;
      });
      
      // Map the sorted data to include calculated rank
      return sortedEmpStats.map(emp => {
        const originalIndex = netScoreSorted.findIndex(item => item.id === emp.id);
        return {
          ...emp,
          calculatedRank: originalIndex + 1
        };
      });
    }, [sortedEmpStats, filteredAnalytics]);
    
    const handleSort = (key: string) => {
      let direction: 'asc' | 'desc' = 'asc';
      if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
        direction = 'desc';
      }
      setSortConfig({ key, direction });
    };

    const getSortIcon = (columnName: string) => {
      if (!sortConfig || sortConfig.key !== columnName) {
        return null;
      }
      return sortConfig.direction === 'asc' ? '↑' : '↓';
    };
    
    return (
      <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2">
      {/* Reminder Bar */}
      {(analytics.dueSoonReminders.length > 0 || analytics.overdueReminders.length > 0) && (
        <div 
          onClick={() => setView('reminders')}
          className="bg-blue-600 text-white p-4 rounded-xl flex items-center justify-between shadow-lg shadow-blue-200 cursor-pointer hover:bg-blue-700 transition-colors"
        >
          <div className="flex items-center gap-3">
            <Bell className="animate-bounce" size={20} />
            <div className="text-left">
              <p className="font-bold text-sm">Task Follow-ups Pending</p>
              <p className="text-xs opacity-90">You have {analytics.overdueReminders.length} overdue and {analytics.dueSoonReminders.length} tasks due shortly.</p>
            </div>
          </div>
          <button className="text-xs font-bold bg-white/20 px-3 py-1 rounded-full flex items-center gap-1">View All <ChevronRight size={12}/></button>
        </div>
      )}

      {/* Alert Bar */}
      {analytics.alerts.length > 0 && (
        <div className="bg-rose-600 text-white p-4 rounded-xl flex items-center justify-between shadow-lg shadow-rose-200">
          <div className="flex items-center gap-3">
            <AlertTriangle className="animate-bounce" />
            <div className="text-left">
              <p className="font-bold text-sm">Mechanical Maintenance Alert</p>
              <p className="text-xs opacity-90">Recurring issues detected: {analytics.alerts.map(a => `${a?.catName} (${a?.count}x)`).join(', ')}</p>
            </div>
          </div>
          <button onClick={() => setView('admin')} className="text-xs font-bold bg-white/20 px-3 py-1 rounded-full">Investigate</button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="p-4 bg-gradient-to-r from-slate-900 to-slate-800 text-white h-fit">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className={`w-12 h-12 rounded-full flex items-center justify-center border-2 ${analytics.quota.quotaReached ? 'border-emerald-500 bg-emerald-500/10' : 'border-slate-600'}`}>
                <Award className={analytics.quota.quotaReached ? 'text-emerald-500' : 'text-slate-500'} />
              </div>
              <div className="text-left">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Supervisor Quota</p>
                <p className="font-bold">{analytics.quota.pos} Positives / {analytics.quota.neg} Negatives Logged</p>
              </div>
            </div>
            <div className="flex-1 max-w-xs text-left">
              <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                <div 
                  className={`h-full transition-all duration-1000 ${analytics.quota.quotaReached ? 'bg-emerald-500' : 'bg-amber-500'}`} 
                  style={{ width: `${Math.min(100, (analytics.quota.pos / Math.max(1, analytics.quota.neg)) * 100)}%` }} 
                />
              </div>
              <p className="text-[10px] text-slate-400 mt-1 italic">Fairness Rule: Log 1 positive for every 1 negative.</p>
            </div>
          </div>
        </Card>

        <div className="grid grid-cols-2 gap-4 text-left">
          <Card className="p-4 flex flex-col justify-center border-l-4 border-emerald-500">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Global Positives</p>
            <p className="text-2xl font-black text-emerald-600">{incidents.filter(i => i.type === 'Positive').length}</p>
          </Card>
          <Card className="p-4 flex flex-col justify-center border-l-4 border-rose-500">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Global Negatives</p>
            <p className="text-2xl font-black text-rose-600">{incidents.filter(i => i.type === 'Negative').length}</p>
          </Card>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-6 col-span-2">
          <h3 className="font-bold text-slate-800 mb-6 flex items-center gap-2"><Zap size={18} /> Shift Performance Analysis</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.shiftData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip cursor={{fill: '#f8fafc'}} />
                <Legend iconType="circle" />
                <Bar dataKey="positive" fill="#10b981" radius={[4, 4, 0, 0]} name="Positive Events" />
                <Bar dataKey="negative" fill="#f43f5e" radius={[4, 4, 0, 0]} name="Negative Events" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6 text-left">
          <h3 className="font-bold text-slate-800 mb-6 flex items-center gap-2"><ShieldCheck size={18} /> Safety & Training</h3>
          <div className="space-y-4 text-left">
            {analytics.empStats.filter(e => e.trainingFlag || e.streakDays > 7).slice(0, 5).map(emp => (
              <div key={emp.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-[10px] ${emp.trainingFlag ? 'bg-rose-100 text-rose-600' : 'bg-emerald-100 text-emerald-600'}`}>
                    {emp.trainingFlag ? <AlertTriangle size={14}/> : <Award size={14}/>}
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-bold">{emp.name}</p>
                    <p className="text-[10px] text-slate-400 uppercase">{emp.id}</p>
                  </div>
                </div>
                <div className="text-right">
                  {emp.trainingFlag ? (
                    <Badge variant="danger">Refresher</Badge>
                  ) : (
                    <div className="text-emerald-600 flex items-center gap-1">
                      <Zap size={10} className="fill-emerald-600" />
                      <span className="text-xs font-black">{emp.streakDays}d Streak</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4 text-left">
          <h3 className="font-bold text-slate-800 flex items-center gap-2 text-xl"><Trophy size={20} className="text-amber-500" /> Employee Performance Leaderboard</h3>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="success">Net Positive</Badge>
            <Badge variant="warning">Neutral</Badge>
            <Badge variant="danger">Improvement Needed</Badge>
          </div>
        </div>
        
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex flex-wrap gap-2">
            {(['daily', 'weekly', 'monthly', 'yearly', 'all'] as const).map(range => (
              <button
                key={range}
                onClick={() => { setDateRange(range); setCustomDateRange({ start: '', end: '' }); }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${dateRange === range ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}
              >
                {range.charAt(0).toUpperCase() + range.slice(1)}
              </button>
            ))}
            <button
              onClick={() => setDateRange('custom')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${dateRange === 'custom' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}
            >
              Custom
            </button>
          </div>
          
          <div className="flex flex-wrap gap-2 items-center">
            {dateRange === 'custom' && (
              <div className="flex flex-wrap gap-2">
                <input
                  type="date"
                  value={customDateRange.start}
                  onChange={(e) => setCustomDateRange({...customDateRange, start: e.target.value})}
                  className="p-1.5 text-xs border rounded-lg"
                />
                <span className="self-center text-xs">to</span>
                <input
                  type="date"
                  value={customDateRange.end}
                  onChange={(e) => setCustomDateRange({...customDateRange, end: e.target.value})}
                  className="p-1.5 text-xs border rounded-lg"
                />
              </div>
            )}
            <button 
              onClick={() => {
                // Export leaderboard data
                const csvContent = [
                  ['Rank', 'Employee Name', 'ID', 'Shift', 'Positive', 'Negative', 'Attendance', 'Net Score'],
                  ...rankedEmpStats.map(emp => [
                    emp.calculatedRank,
                    emp.name,
                    emp.id,
                    emp.shift,
                    `+${emp.posScore}`,
                    `-${emp.negScore}`,
                    `-${emp.attPenalty}`,
                    `${emp.netScore > 0 ? '+' : ''}${emp.netScore}`
                  ])
                ].map(row => row.join(',')).join('\n');
                
                const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.setAttribute('href', url);
                link.setAttribute('download', `Leaderboard_${dateRange}_${new Date().toISOString().split('T')[0]}.csv`);
                link.style.visibility = 'hidden';
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
              }}
              className="px-4 py-2 bg-slate-800 text-white rounded-lg text-xs font-bold hover:bg-slate-900 transition-colors flex items-center gap-2"
            >
              <Download size={14} /> Export CSV
            </button>
          </div>
        </div>
        <div className="overflow-x-auto text-left">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100">
                <th className="pb-4 text-[10px] font-black text-slate-400 uppercase tracking-widest cursor-pointer hover:text-slate-600" onClick={() => handleSort('rank')}>
                  Rank {getSortIcon('rank')}
                </th>
                <th className="pb-4 text-[10px] font-black text-slate-400 uppercase tracking-widest cursor-pointer hover:text-slate-600" onClick={() => handleSort('employee')}>
                  Employee {getSortIcon('employee')}
                </th>
                <th className="pb-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center cursor-pointer hover:text-slate-600" onClick={() => handleSort('positive')}>
                  Positive {getSortIcon('positive')}
                </th>
                <th className="pb-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center cursor-pointer hover:text-slate-600" onClick={() => handleSort('negative')}>
                  Negative {getSortIcon('negative')}
                </th>
                <th className="pb-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center cursor-pointer hover:text-slate-600" onClick={() => handleSort('attendance')}>
                  Attendance {getSortIcon('attendance')}
                </th>
                <th className="pb-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right cursor-pointer hover:text-slate-600" onClick={() => handleSort('netScore')}>
                  Net Score {getSortIcon('netScore')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {rankedEmpStats.map((emp) => {
                const isTop = emp.calculatedRank < 4; // Top 3 based on net score
                const statusColor = emp.netScore > 0 ? 'text-emerald-600' : emp.netScore < 0 ? 'text-rose-600' : 'text-amber-600';
                const statusBg = emp.netScore > 0 ? 'bg-emerald-50' : emp.netScore < 0 ? 'bg-rose-50' : 'bg-amber-50';

                return (
                  <tr key={emp.id} className="group hover:bg-slate-50 transition-colors">
                    <td className="py-4 font-black text-slate-300 group-hover:text-slate-900 transition-colors">
                      {isTop ? <span className="text-lg">#{emp.calculatedRank}</span> : `#${emp.calculatedRank}`}
                    </td>
                    <td className="py-4">
                      <div className="flex items-center gap-3 text-left">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${statusBg} ${statusColor}`}>
                          {emp.name.charAt(0)}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-900">{emp.name}</p>
                          <p className="text-[10px] text-slate-400 uppercase font-bold tracking-tighter">ID: {emp.id} • {emp.shift}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 text-center">
                      <span className="text-xs font-bold text-emerald-500">+{emp.posScore}</span>
                    </td>
                    <td className="py-4 text-center">
                      <span className="text-xs font-bold text-rose-400">-{emp.negScore}</span>
                    </td>
                    <td className="py-4 text-center">
                      <span className="text-xs font-bold text-slate-400">{emp.attPenalty} pts</span>
                    </td>
                    <td className="py-4 text-right">
                      <div className={`inline-block px-3 py-1 rounded-lg text-sm font-black shadow-sm ${statusBg} ${statusColor} border border-current opacity-70`}>
                        {emp.netScore > 0 ? '+' : ''}{emp.netScore}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {rankedEmpStats.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400 italic">No employee data logged yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

  const LogFormView = () => {
    const [search, setSearch] = useState('');
    const [selectedEmp, setSelectedEmp] = useState<Employee | null>(null);
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [evidence, setEvidence] = useState<string | null>(null);
    
    // Helper function to determine the shift based on current time
    const getCurrentShift = (): string => {
      const now = new Date();
      const hours = now.getHours();
      const minutes = now.getMinutes();
      
      // Define shift boundaries
      const morningStart = 6; // 6 AM
      const afternoonStart = 14; // 2 PM (14:00)
      const nightStart = 22; // 10 PM (22:00)
      
      if ((hours >= morningStart && hours < afternoonStart) || 
          (hours === afternoonStart && minutes === 0)) {
        // Morning shift: 6:00 AM to 1:59 PM (13:59)
        return 'Morning';
      } else if ((hours >= afternoonStart && hours < nightStart) || 
                 (hours === nightStart && minutes === 0)) {
        // Afternoon shift: 2:00 PM to 9:59 PM (21:59)
        return 'Afternoon';
      } else {
        // Night shift: 10:00 PM to 5:59 AM next day
        return 'Night';
      }
    };
    
    const filteredEmployees = employees.filter(e => 
      e.name.toLowerCase().includes(search.toLowerCase()) || 
      e.id.toLowerCase().includes(search.toLowerCase())
    );

    const handlePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        const reader = new FileReader();
        reader.onloadend = () => setEvidence(reader.result as string);
        reader.readAsDataURL(file);
      }
    };

    return (
      <div className="max-w-xl mx-auto py-4 text-left">
        <h2 className="text-xl font-bold mb-6 flex items-center gap-2"><PlusCircle className="text-blue-600" /> Incident Entry Form</h2>
        <Card className="p-8 shadow-xl shadow-slate-200/50">
          <form className="space-y-5" onSubmit={(e) => {
            e.preventDefault();
            if (!selectedEmp) return alert('Select an employee first.');
            const fd = new FormData(e.currentTarget);
            const catId = fd.get('category') as string;
            const cat = categories.find(c => c.id === catId);
            const severity = fd.get('severity') as Severity;
            const timeImp = parseInt(fd.get('time') as string) || 0;
            
            let calculatedScore = severityScores[severity] || 5; // Default to 5 if not found
            if (cat?.type === 'Attendance') {
              calculatedScore = Math.ceil(timeImp / 15);
            }

            const newRecord: IncidentRecord = {
              id: `INC-${Date.now()}`,
              timestamp: fd.get('eventDate') as string,
              logDate: new Date().toISOString(),
              shift: fd.get('shift') as string,
              employeeId: selectedEmp.id,
              type: cat?.type || 'Negative',
              categoryId: catId,
              description: fd.get('desc') as string,
              severity: severity,
              score: calculatedScore,
              timeImpact: timeImp,
              supervisor: currentUser?.username || 'admin',
              isApproved: false,
              evidenceBase64: evidence || undefined
            };

            const updatedIncidents = [newRecord, ...incidents];
            setIncidents(updatedIncidents);
            
            // Save to Supabase immediately
            supabaseService.saveIncidents(updatedIncidents).catch(error => {
              console.error('Error saving incident to Supabase:', error);
            });
            
            setView('dashboard');
          }}>
            <div className="relative">
              <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Employee Search (ID or Name)</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                <input 
                  type="text" 
                  value={selectedEmp ? `${selectedEmp.name} (${selectedEmp.id})` : search}
                  placeholder="Type to search..." 
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500"
                  onChange={(e) => {setSearch(e.target.value); setSelectedEmp(null); setIsDropdownOpen(true);}}
                  onFocus={() => setIsDropdownOpen(true)}
                />
                {selectedEmp && <button type="button" onClick={() => setSelectedEmp(null)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"><X size={16} /></button>}
              </div>
              {isDropdownOpen && !selectedEmp && (
                <div className="absolute z-50 w-full mt-1 bg-white border rounded-xl shadow-2xl max-h-48 overflow-y-auto">
                  {filteredEmployees.map(emp => (
                    <button 
                      key={emp.id} type="button" 
                      className="w-full text-left p-3 hover:bg-slate-50 border-b flex justify-between"
                      onClick={() => {setSelectedEmp(emp); setIsDropdownOpen(false);}}
                    >
                      <span className="font-bold">{emp.name}</span>
                      <span className="text-slate-400 text-xs">{emp.id} • {emp.shift}</span>
                    </button>
                  ))}
                  {filteredEmployees.length === 0 && <p className="p-4 text-xs text-slate-400">No results found.</p>}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1 uppercase">Event Date</label>
                <input name="eventDate" type="date" required className="w-full p-3 border rounded-xl outline-none focus:ring-2 focus:ring-blue-500" defaultValue={new Date().toISOString().split('T')[0]} />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1 uppercase">Shift</label>
                <select name="shift" className="w-full p-3 border rounded-xl outline-none" defaultValue={selectedEmp?.shift || getCurrentShift()}>
                  <option>Morning</option>
                  <option>Afternoon</option>
                  <option>Night</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1 uppercase">Event Category</label>
                <select name="category" required className="w-full p-3 border rounded-xl">
                  {categories.filter(c => c.isActive).map(c => <option key={c.id} value={c.id}>{c.name} ({c.type})</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1 uppercase">Severity</label>
                <select name="severity" className="w-full p-3 border rounded-xl">
                  {Object.keys(DEFAULT_SEVERITY_SCORES).map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-tighter">Time Impact (min - used for penalty)</label>
                <input name="time" type="number" defaultValue="0" min="0" className="w-full p-3 border rounded-xl outline-none" />
              </div>
              <div className="flex items-end">
                <label className="w-full cursor-pointer flex items-center justify-center gap-2 p-3 border-2 border-dashed rounded-xl border-slate-200 hover:bg-slate-50 text-slate-500 text-xs font-bold transition-all">
                  <Camera size={16} />
                  {evidence ? 'Evidence Attached' : 'Attach Photo'}
                  <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handlePhoto} />
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1 uppercase">Detailed Description</label>
              <textarea name="desc" required className="w-full p-3 border rounded-xl h-24 outline-none focus:ring-2 focus:ring-blue-500" placeholder="Describe the incident..."></textarea>
            </div>

            <button type="submit" className="w-full bg-blue-600 text-white py-4 rounded-xl font-bold shadow-lg shadow-blue-200 active:scale-95 transition-all">Submit Entry</button>
          </form>
        </Card>
      </div>
    );
  };

  const AuditView = () => (
    <div className="space-y-4 text-left">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold">Audit History</h2>
        <button onClick={() => exportToCSV(incidents, `Audit_Trail_${new Date().toISOString().split('T')[0]}.csv`)} className="text-xs font-bold text-slate-500 flex items-center gap-1 hover:text-blue-600 transition-colors">
          <Download size={14} /> Export All Data
        </button>
      </div>
      {incidents.map(i => (
        <Card key={i.id} className="p-4 flex gap-4 transition-all hover:shadow-md">
          <div className="shrink-0">
            {i.evidenceBase64 ? (
              <img src={i.evidenceBase64} className="w-16 h-16 rounded-lg object-cover border" alt="evidence" />
            ) : (
              <div className={`w-16 h-16 rounded-lg flex items-center justify-center ${i.type === 'Positive' ? 'bg-emerald-50 text-emerald-500' : 'bg-rose-50 text-rose-500'}`}>
                {i.type === 'Positive' ? <CheckCircle /> : <AlertTriangle />}
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <p className="font-bold text-slate-900 flex items-center gap-2">
                  {employees.find(e => e.id === i.employeeId)?.name} 
                  <span className="text-[10px] text-slate-400 font-normal px-1 bg-slate-100 rounded tracking-tighter">#{i.employeeId}</span>
                </p>
                <p className="text-[10px] text-slate-400 uppercase font-black">{i.shift} Shift • {new Date(i.timestamp).toLocaleDateString()}</p>
              </div>
              <div className="text-right flex flex-col items-end gap-1">
                <span className={`text-sm font-black ${i.type === 'Positive' ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {i.type === 'Positive' ? '+' : '-'}{i.score} PTS
                </span>
                <button 
                  onClick={() => { setEditingItem({ relatedIncidentId: i.id, title: `Follow-up: ${categories.find(c => c.id === i.categoryId)?.name}` }); setModalType('reminder'); }}
                  className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded hover:bg-blue-600 hover:text-white transition-all flex items-center gap-1"
                >
                  <Bell size={10} /> Set Follow-up
                </button>
              </div>
            </div>
            <p className="mt-2 text-sm text-slate-600 line-clamp-2">{i.description}</p>
          </div>
        </Card>
      ))}
      {incidents.length === 0 && <p className="text-center py-20 text-slate-300 italic">No records found.</p>}
    </div>
  );

  const SettingsView = () => {
    const isAdmin = currentUser?.role === 'admin';

    const SectionHeader = ({ title, icon: Icon, type }: { title: string, icon: any, type: BulkType }) => (
      <div className="p-6 border-b flex justify-between items-center bg-slate-50/50">
        <h3 className="font-bold flex items-center gap-2 text-slate-900"><Icon size={18} /> {title}</h3>
        {isAdmin && (
          <div className="flex gap-2">
            <button 
              onClick={() => {
                const filename = `${title}_Export_${new Date().toISOString().split('T')[0]}.csv`;
                if (type === 'Staff') exportToCSV(employees, filename);
                else if (type === 'Category') exportToCSV(categories, filename);
                else if (type === 'User') exportToCSV(users, filename);
              }} 
              className="text-slate-400 p-2 rounded-lg hover:bg-slate-100 transition-colors" 
              title="Export to CSV"
            >
              <Download size={18} />
            </button>
            <button 
              onClick={() => { setBulkImportType(type); setModalType('bulk'); }} 
              className="text-emerald-600 p-2 rounded-lg hover:bg-emerald-50 transition-colors" 
              title="Bulk Import CSV"
            >
              <Upload size={18} />
            </button>
            <button 
              onClick={() => { 
                if (type === 'Staff') setModalType('employee');
                else if (type === 'Category') setModalType('category');
                else if (type === 'User') setModalType('user');
                setEditingItem(null); 
              }} 
              className="text-blue-600 p-2 rounded-lg hover:bg-blue-50 transition-colors"
            >
              <PlusCircle size={24} />
            </button>
          </div>
        )}
      </div>
    );

    return (
      <div className="space-y-8 animate-in fade-in text-left">
        {!isAdmin && (
          <div className="bg-amber-50 border border-amber-200 text-amber-700 p-4 rounded-xl flex items-center gap-3">
            <Eye className="shrink-0" size={20} />
            <p className="text-sm font-medium">Viewing in Read-Only Mode. Only Administrators can modify system settings.</p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <Card>
            <SectionHeader title="Categories" icon={Filter} type="Category" />
            <div className="p-4 space-y-2 max-h-64 overflow-y-auto">
              {categories.map(cat => (
                <div key={cat.id} className="flex items-center justify-between p-2 border rounded-xl group">
                  <div className="flex flex-col">
                    <span className="text-sm font-bold">{cat.name}</span>
                    <span className="text-[10px] text-slate-400 uppercase">{cat.type} • {cat.defaultSeverity}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={cat.isActive ? 'success' : 'default'}>{cat.isActive ? 'Active' : 'Disabled'}</Badge>
                    {isAdmin && (
                      <>
                        <button onClick={() => setCategories(categories.map(c => c.id === cat.id ? {...c, isActive: !c.isActive} : c))} className="p-2 text-slate-400 hover:text-amber-500" title="Toggle Active"><Power size={14} /></button>
                        <button onClick={() => { setEditingItem(cat); setModalType('category'); }} className="p-2 text-slate-400 hover:text-blue-500" title="Edit Category"><Edit2 size={14} /></button>
                        <button onClick={() => handleDeleteCategory(cat.id)} className="p-2 text-slate-400 hover:text-rose-500" title="Delete Category"><Trash2 size={14} /></button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <SectionHeader title="Staff Management" icon={UserIcon} type="Staff" />
            <div className="p-4 space-y-2 max-h-64 overflow-y-auto">
              {employees.map(emp => (
                <div key={emp.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <div>
                    <p className="text-xs font-bold">{emp.name}</p>
                    <p className="text-[10px] text-slate-400">ID: {emp.id}</p>
                  </div>
                  {isAdmin && (
                    <div className="flex gap-1">
                      <button onClick={() => { setEditingItem(emp); setModalType('employee'); }} className="text-blue-400 p-2 hover:bg-blue-50 rounded-lg">
                        <Edit2 size={14} />
                      </button>
                      <button onClick={() => setEmployees(employees.filter(e => e.id !== emp.id))} className="text-rose-500 p-2 hover:bg-rose-100 rounded-lg">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left">
          <Card className="p-6">
            <h3 className="font-bold mb-4 flex items-center gap-2 text-slate-900"><Zap size={18}/> Scoring Matrix</h3>
            <div className="space-y-4">
              {(Object.entries(severityScores) as [Severity, number][]).map(([lvl, pts]) => (
                <div key={lvl} className="flex items-center justify-between border-b pb-2">
                  <span className="text-sm text-slate-600">{lvl} Incident</span>
                  <input 
                    type="number" 
                    value={pts} 
                    disabled={!isAdmin}
                    onChange={e => setSeverityScores({...severityScores, [lvl]: parseInt(e.target.value)})} 
                    className={`w-16 p-1 text-center border rounded font-black text-blue-600 transition-all ${!isAdmin ? 'bg-slate-50 text-slate-400 border-slate-200 cursor-not-allowed opacity-75' : 'focus:border-blue-500'}`}
                  />
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <SectionHeader title="User Accounts" icon={ShieldCheck} type="User" />
            <div className="p-4 space-y-3">
              <div className="space-y-2 max-h-64 overflow-y-auto pr-2">
                {users.map(u => (
                  <div key={u.id} className="flex justify-between items-center p-3 border rounded-xl bg-white shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-3 text-left">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${u.role === 'admin' ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-100 text-slate-600'}`}>
                        <UserIcon size={14} />
                      </div>
                      <div>
                        <p className="text-sm font-bold">{u.username}</p>
                        <p className="text-[10px] text-slate-400 uppercase tracking-widest">{u.role}</p>
                      </div>
                    </div>
                    {isAdmin && (
                      <div className="flex gap-1">
                        <button onClick={() => { setEditingItem(u); setModalType('user'); }} className="text-blue-400 p-2 hover:bg-blue-50 rounded-lg" title="Edit User Role">
                          <Edit2 size={14} />
                        </button>
                        <button onClick={() => handleResetPassword(u.id)} className="text-amber-500 p-2 hover:bg-amber-50 rounded-lg" title="Reset Password to Default">
                          <Key size={14} />
                        </button>
                        {u.id !== 'USR-001' && (
                          <button onClick={() => setUsers(users.filter(usr => usr.id !== u.id))} className="text-rose-400 p-2 hover:bg-rose-50 rounded-lg" title="Remove User">
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </div>
      </div>
    );
  };

  const TopNavbar = () => (
    <header className="fixed top-0 left-0 right-0 h-16 bg-white/80 backdrop-blur-md border-b border-slate-200 z-[150] flex items-center justify-between px-4 lg:px-8">
      <div className="flex items-center gap-3">
        <div className="lg:hidden w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white shadow-lg"><Zap size={20} /></div>
        <div className="hidden lg:flex items-center gap-2">
           <Zap className="text-blue-600" size={24} />
           <h1 className="font-black text-xl text-slate-900 tracking-tighter">CementPack <span className="text-blue-600">Pro</span></h1>
        </div>
        <div className="h-6 w-px bg-slate-200 mx-4 hidden sm:block" />
        <div className="hidden sm:flex flex-col text-left">
           <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              <Clock size={10} />
              {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
           </div>
           <p className="text-xs font-bold text-slate-900 capitalize text-left">{view === 'performance' ? 'Staff Report' : view}</p>
        </div>
      </div>

      <div className="flex items-center gap-4 lg:gap-6">
        <div className="relative">
          <button 
            onClick={() => setView('reminders')}
            className={`p-2.5 rounded-xl transition-all relative ${view === 'reminders' ? 'bg-blue-50 text-blue-600' : 'text-slate-400 hover:bg-slate-50'}`}
          >
            <Bell size={20} />
            {(analytics.overdueReminders.length > 0 || analytics.dueSoonReminders.length > 0) && (
              <div className="absolute top-2 right-2 w-2 h-2 bg-rose-500 rounded-full ring-2 ring-white" />
            )}
          </button>
        </div>

        <div className="h-8 w-px bg-slate-200 hidden md:block" />

        <button 
          onClick={() => setView('profile')}
          className="flex items-center gap-3 p-1.5 hover:bg-slate-50 rounded-2xl transition-all group"
        >
          <div className="text-right hidden sm:block">
            <p className="text-xs font-black text-slate-900 leading-none group-hover:text-blue-600 transition-colors">{currentUser?.fullName}</p>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter mt-1">{currentUser?.designation}</p>
          </div>
          <div className="relative">
            <img 
              src={currentUser?.imageUrl || `https://ui-avatars.com/api/?name=${currentUser?.fullName}&background=random`} 
              className="w-10 h-10 rounded-xl object-cover ring-2 ring-transparent group-hover:ring-blue-100 transition-all shadow-sm"
              alt="User"
            />
            <div className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-emerald-500 border-2 border-white rounded-full" />
          </div>
        </button>

        <div className="hidden sm:flex items-center gap-2 text-xs font-bold text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-200">
          <Database size={14} />
          <span>Supabase</span>
        </div>

        <button 
          onClick={() => setCurrentUser(null)}
          className="p-2.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all"
          title="Sign Out"
        >
          <LogOut size={20} />
        </button>
      </div>
    </header>
  );

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-6 text-left">
        <Card className="max-w-md w-full p-8 shadow-2xl">
          <div className="flex flex-col items-center mb-8">
            <div className="w-16 h-16 bg-slate-900 rounded-2xl flex items-center justify-center text-white mb-4 shadow-xl border border-slate-800">
              <Lock size={32} />
            </div>
            <h1 className="text-2xl font-black text-slate-900">CementPack Pro</h1>
            <p className="text-slate-400 text-xs uppercase tracking-widest font-bold">Authentication Required</p>
          </div>
          <form onSubmit={handleLogin} className="space-y-4">
            <input name="username" type="text" placeholder="Username" required className="w-full px-5 py-4 rounded-xl bg-slate-50 border outline-none focus:ring-2 focus:ring-slate-900" />
            <input name="password" type="password" placeholder="Password" required className="w-full px-5 py-4 rounded-xl bg-slate-50 border outline-none focus:ring-2 focus:ring-slate-900" />
            <button type="submit" className="w-full bg-slate-900 text-white py-4 rounded-xl font-black hover:bg-slate-800 transition-all active:scale-95">LOG IN</button>
          </form>
          <p className="mt-8 text-center text-[10px] text-slate-400 uppercase tracking-widest leading-relaxed">System Admin v2.3.0<br/>Plant ID: CP-WEST-04</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <TopNavbar />

      <div className="flex flex-1 pt-16">
        {/* Navigation Sidebar */}
        <nav className="fixed bottom-0 left-0 right-0 lg:sticky lg:top-16 lg:h-[calc(100vh-64px)] lg:w-72 bg-white border-t lg:border-t-0 lg:border-r border-slate-200 z-[100] flex lg:flex-col items-center py-4 lg:py-8">
          <div className="flex-1 w-full flex lg:flex-col justify-around lg:justify-start gap-1 px-4 overflow-x-auto lg:overflow-x-visible">
            {[
              { id: 'dashboard', icon: LayoutDashboard, label: 'Dashboard' },
              { id: 'reminders', icon: Bell, label: 'Reminders' },
              { id: 'performance', icon: TrendingUp, label: 'Staff Report' },
              { id: 'form', icon: PlusCircle, label: 'Add Log' },
              { id: 'history', icon: History, label: 'Audit Trail' },
              { id: 'admin', icon: Settings, label: 'Settings' },
              { id: 'profile', icon: UserCircle, label: 'Profile' }
            ].map(item => (
              <button
                key={item.id}
                onClick={() => setView(item.id as any)}
                className={`flex flex-col lg:flex-row items-center gap-1 lg:gap-4 px-3 lg:px-6 py-3 lg:py-3.5 rounded-2xl text-[10px] lg:text-sm font-bold transition-all shrink-0 lg:shrink ${
                  view === item.id ? 'bg-blue-600 text-white shadow-xl shadow-blue-100 lg:scale-105' : 'text-slate-400 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <item.icon size={20} />
                <span>{item.label}</span>
              </button>
            ))}
          </div>

          <div className="hidden lg:block w-full px-6 mt-auto">
             <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 text-left">
                <p className="text-[10px] font-black text-slate-400 uppercase mb-2">System Status</p>
                <div className="flex items-center gap-2">
                   <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                   <p className="text-[10px] font-bold text-slate-600">All Modules Online</p>
                </div>
             </div>
          </div>
        </nav>

        {/* Main Content Area */}
        <main className="flex-1 p-4 lg:p-12 pb-24 lg:pb-12 max-w-7xl mx-auto w-full overflow-x-hidden">
          {view === 'dashboard' && <DashboardView />}
          {view === 'form' && <LogFormView />}
          {view === 'history' && <AuditView />}
          {view === 'admin' && <SettingsView />}
          {view === 'profile' && <ProfileView />}
          {view === 'performance' && <PerformanceView />}
          {view === 'reminders' && <RemindersView />}
        </main>
      </div>

      {/* GLOBAL MODALS (LIFTED) */}
      <Modal isOpen={modalType === 'bulk'} onClose={() => setModalType(null)} title={`Bulk ${bulkImportType} Import`}>
          <div className="space-y-6 text-left">
            <div className="p-4 bg-blue-50 rounded-xl border border-blue-100">
              <h4 className="font-bold text-xs text-blue-700 uppercase mb-2">Required Columns (CSV)</h4>
              <p className="text-[11px] text-blue-600 leading-relaxed">
                {bulkImportType === 'Staff' && <strong>ID, Name, Shift</strong>}
                {bulkImportType === 'Category' && <strong>ID, Name, Type, DefaultSeverity, IsActive</strong>}
                {bulkImportType === 'User' && <strong>Username, Role, FullName, Designation</strong>}
              </p>
            </div>
            <label className="block w-full cursor-pointer p-10 border-2 border-dashed rounded-3xl text-center hover:bg-slate-50 hover:border-blue-300 transition-all group">
              <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 group-hover:bg-blue-100 transition-all">
                <FileSpreadsheet className="text-slate-400 group-hover:text-blue-600" size={32} />
              </div>
              <p className="text-sm font-bold text-slate-600">Select {bulkImportType} CSV file</p>
              <p className="text-[10px] text-slate-400 mt-1">First row must be header. Duplicates by unique ID/Username are skipped.</p>
              <input type="file" accept=".csv" className="hidden" onChange={(e) => handleBulkImport(e, bulkImportType)} />
            </label>
          </div>
        </Modal>

        <Modal isOpen={modalType === 'category'} onClose={() => { setModalType(null); setEditingItem(null); }} title={editingItem ? "Edit Category" : "New Category"}>
          <form onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            const catData = {
              id: editingItem?.id || `CAT-${Date.now()}`,
              name: fd.get('name') as string,
              type: fd.get('type') as EntryType,
              defaultSeverity: fd.get('severity') as Severity,
              isActive: editingItem ? editingItem.isActive : true
            };
            if (editingItem) {
              setCategories(categories.map(c => c.id === editingItem.id ? catData : c));
            } else {
              setCategories([...categories, catData]);
            }
            setModalType(null);
            setEditingItem(null);
          }} className="space-y-4 text-left">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Category Name</label>
              <input name="name" defaultValue={editingItem?.name} placeholder="Category Name" required className="w-full p-3 border rounded-xl" />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Type</label>
              <select name="type" defaultValue={editingItem?.type || 'Negative'} className="w-full p-3 border rounded-xl">
                <option value="Positive">Positive</option>
                <option value="Negative">Negative</option>
                <option value="Attendance">Attendance</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Default Severity</label>
              <select name="severity" defaultValue={editingItem?.defaultSeverity || 'Minor'} className="w-full p-3 border rounded-xl">
                {Object.keys(DEFAULT_SEVERITY_SCORES).map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <button className="w-full bg-slate-900 text-white py-3 rounded-xl font-bold">{editingItem ? "Update" : "Add"} Category</button>
          </form>
        </Modal>

        <Modal isOpen={modalType === 'employee'} onClose={() => { setModalType(null); setEditingItem(null); }} title={editingItem ? "Edit Staff member" : "Add Staff Member"}>
          <form onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            const empData = {
              id: editingItem?.id || fd.get('eid') as string,
              name: fd.get('name') as string,
              shift: fd.get('shift') as string,
            };
            if (editingItem) {
              setEmployees(employees.map(e => e.id === editingItem.id ? empData : e));
            } else {
              setEmployees([...employees, empData]);
            }
            setModalType(null);
            setEditingItem(null);
          }} className="space-y-4 text-left">
            <input name="eid" defaultValue={editingItem?.id} placeholder="Employee ID (e.g. E102)" required disabled={!!editingItem} className="w-full p-3 border rounded-xl disabled:bg-slate-50 disabled:text-slate-400" />
            <input name="name" defaultValue={editingItem?.name} placeholder="Full Name" required className="w-full p-3 border rounded-xl" />
            <select name="shift" defaultValue={editingItem?.shift || 'Morning'} className="w-full p-3 border rounded-xl">
              <option>Morning</option>
              <option>Afternoon</option>
              <option>Night</option>
            </select>
            <button className="w-full bg-slate-900 text-white py-3 rounded-xl font-bold">{editingItem ? "Update" : "Register"} Staff</button>
          </form>
        </Modal>

        <Modal isOpen={modalType === 'user'} onClose={() => { setModalType(null); setEditingItem(null); }} title={editingItem ? "Edit System User" : "New System User"}>
          <form onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            const userData = {
              id: editingItem?.id || `USR-${Date.now()}`,
              username: fd.get('user') as string,
              role: fd.get('role') as UserRole,
              fullName: fd.get('fullName') as string,
              designation: fd.get('designation') as string,
              password: editingItem ? editingItem.password : 'Password@123',
              phone: '',
              email: '',
              address: ''
            } as AppUser;

            if (editingItem) {
              const updated = { ...editingItem, ...userData };
              setUsers(users.map(u => u.id === editingItem.id ? updated : u));
              if (currentUser?.id === editingItem.id) {
                setCurrentUser(updated);
              }
              alert('User details updated.');
            } else {
              setUsers([...users, userData]);
              alert('User created with default password: Password@123');
            }
            setModalType(null);
            setEditingItem(null);
          }} className="space-y-4 text-left">
            {!editingItem && (
              <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 mb-4">
                <p className="text-xs text-blue-700 font-medium flex items-center gap-2">
                  <ShieldCheck size={14} /> System enforces default password: <span className="font-bold">Password@123</span>
                </p>
              </div>
            )}
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Username</label>
              <input name="user" defaultValue={editingItem?.username} placeholder="Username (login)" required disabled={!!editingItem} className="w-full p-3 border rounded-xl focus:ring-2 focus:ring-blue-500 outline-none disabled:bg-slate-50 disabled:text-slate-400" />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Full Name</label>
              <input name="fullName" defaultValue={editingItem?.fullName} placeholder="Display Name" required className="w-full p-3 border rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Designation</label>
              <input name="designation" defaultValue={editingItem?.designation} placeholder="e.g. Supervisor" required className="w-full p-3 border rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Access Role</label>
              <select name="role" defaultValue={editingItem?.role || 'supervisor'} className="w-full p-3 border rounded-xl outline-none focus:ring-2 focus:ring-blue-500">
                <option value="supervisor">Supervisor</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <button className="w-full bg-slate-900 text-white py-4 rounded-xl font-bold shadow-lg active:scale-95 transition-all mt-4">
              {editingItem ? "Update Account" : "Create System Account"}
            </button>
          </form>
        </Modal>

        <Modal isOpen={modalType === 'reminder'} onClose={() => { setModalType(null); setEditingItem(null); }} title={editingItem?.id ? "Edit Task Reminder" : "Set Task Reminder"}>
          <form onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            const isEditing = !!editingItem?.id;
            
            const newRem: Reminder = {
              id: isEditing ? editingItem.id : `REM-${Date.now()}`,
              title: fd.get('title') as string,
              description: fd.get('desc') as string,
              targetDate: new Date(`${fd.get('date')}T${fd.get('time')}`).toISOString(),
              isCompleted: isEditing ? editingItem.isCompleted : false,
              createdAt: isEditing ? editingItem.createdAt : new Date().toISOString(),
              createdBy: isEditing ? editingItem.createdBy : (currentUser?.username || 'admin'),
              relatedIncidentId: isEditing ? editingItem.relatedIncidentId : editingItem?.relatedIncidentId,
              recurrence: remRecurrence,
              daysOfWeek: remRecurrence === 'weekly' ? remSelectedDays : undefined
            };

            if (isEditing) {
              setReminders(reminders.map(r => r.id === editingItem.id ? newRem : r));
            } else {
              setReminders([...reminders, newRem]);
            }

            setModalType(null);
            setEditingItem(null);
            alert(isEditing ? 'Reminder updated successfully!' : 'Reminder set successfully!');
          }} className="space-y-4 text-left">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Reminder Title</label>
              <input name="title" defaultValue={editingItem?.title} placeholder="e.g. Check bag dispenser calibration" required className="w-full p-3 border rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Notes / Description</label>
              <textarea name="desc" defaultValue={editingItem?.description} placeholder="Details about the follow-up..." className="w-full p-3 border rounded-xl h-24 focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Date</label>
                <input 
                  name="date" 
                  type="date" 
                  required 
                  className="w-full p-3 border rounded-xl outline-none" 
                  defaultValue={editingItem?.targetDate ? editingItem.targetDate.split('T')[0] : new Date().toISOString().split('T')[0]} 
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Time</label>
                <input 
                  name="time" 
                  type="time" 
                  required 
                  className="w-full p-3 border rounded-xl outline-none" 
                  defaultValue={editingItem?.targetDate ? editingItem.targetDate.split('T')[1].substring(0, 5) : "09:00"} 
                />
              </div>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Recurrence Mode</label>
              <select 
                name="recurrence" 
                value={remRecurrence}
                onChange={(e) => setRemRecurrence(e.target.value as RecurrenceType)}
                className="w-full p-3 border rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="once">Notify once (Single Event)</option>
                <option value="daily">Repeat Daily</option>
                <option value="weekly">Repeat Weekly</option>
                <option value="monthly">Repeat Monthly</option>
              </select>
            </div>

            {remRecurrence === 'weekly' && (
              <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-2">Select Active Days</label>
                <div className="flex justify-between gap-1">
                  {DAYS_OF_WEEK.map((day, idx) => {
                    const isSelected = remSelectedDays.includes(idx);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => {
                          setRemSelectedDays(prev => 
                            isSelected ? prev.filter(d => d !== idx) : [...prev, idx]
                          );
                        }}
                        className={`w-10 h-10 rounded-full flex items-center justify-center text-[10px] font-bold transition-all border ${
                          isSelected 
                            ? 'bg-blue-600 border-blue-600 text-white shadow-md shadow-blue-100' 
                            : 'bg-slate-50 border-slate-200 text-slate-400 hover:border-blue-300'
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <button className="w-full bg-blue-600 text-white py-4 rounded-xl font-bold shadow-lg active:scale-95 transition-all mt-4">
              {editingItem?.id ? "Update Reminder" : "Save Reminder"}
            </button>
          </form>
        </Modal>

        <CameraCaptureModal 
          isOpen={modalType === 'camera'} 
          onClose={() => setModalType(null)} 
          onCapture={handleUpdateProfileImage} 
        />
    </div>
  );
};

createRoot(document.getElementById('root')!).render(<App />);
