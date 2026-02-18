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
  ImageIcon,
  RotateCw,
  Database,
  Wifi,
  WifiOff,
  LogIn
} from 'lucide-react';

// Import Supabase service
import { 
  supabaseService, 
  AppUser, 
  Category, 
  Employee, 
  IncidentRecord, 
  Reminder,
  SeverityScores
} from './supabaseClient';

// --- Types ---
type Severity = 'Minor' | 'Moderate' | 'Major' | 'Critical';
type EntryType = 'Positive' | 'Negative' | 'Attendance';
type UserRole = 'admin' | 'supervisor';
type PerformanceRange = 'Daily' | 'Weekly' | 'Monthly' | 'Yearly' | 'Custom';
type BulkType = 'Staff' | 'Category' | 'User';
type RecurrenceType = 'once' | 'daily' | 'weekly' | 'monthly';

// Update interfaces to match Supabase schema
interface LocalIncidentRecord extends IncidentRecord {
  timeImpact?: number;
  isApproved?: boolean;
  evidenceBase64?: string;
}

interface LocalReminder extends Reminder {
  relatedIncidentId?: string;
}

// --- Constants ---
const DAYS_OF_WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const DEFAULT_SEVERITY_SCORES: Record<Severity, number> = {
  Minor: 5,
  Moderate: 10,
  Major: 20,
  Critical: 40
};

const DEFAULT_CATEGORIES: Category[] = [
  { id: 'p1', name: 'Quality Achievement', type: 'Positive', defaultSeverity: 'Major', isActive: true },
  { id: 'p2', name: 'Safety Initiative', type: 'Positive', defaultSeverity: 'Moderate', isActive: true },
  { id: 'p3', name: 'Process Improvement', type: 'Positive', defaultSeverity: 'Major', isActive: true },
  { id: 'p4', name: 'Team Leadership', type: 'Positive', defaultSeverity: 'Moderate', isActive: true },
  { id: 'p5', name: 'Customer Satisfaction', type: 'Positive', defaultSeverity: 'Major', isActive: true },
  { id: 'n1', name: 'Quality Defect', type: 'Negative', defaultSeverity: 'Moderate', isActive: true },
  { id: 'n2', name: 'Safety Violation', type: 'Negative', defaultSeverity: 'Major', isActive: true },
  { id: 'n3', name: 'Process Deviation', type: 'Negative', defaultSeverity: 'Moderate', isActive: true },
  { id: 'n4', name: 'Equipment Misuse', type: 'Negative', defaultSeverity: 'Major', isActive: true },
  { id: 'n5', name: 'Documentation Error', type: 'Negative', defaultSeverity: 'Minor', isActive: true },
  { id: 'n6', name: 'Communication Issue', type: 'Negative', defaultSeverity: 'Minor', isActive: true },
  { id: 'n7', name: 'Time Management', type: 'Negative', defaultSeverity: 'Moderate', isActive: true },
  { id: 'n8', name: 'QC Failure', type: 'Negative', defaultSeverity: 'Critical', isActive: true },
  { id: 'a1', name: 'Late Arrival', type: 'Attendance', defaultSeverity: 'Moderate', isActive: true },
  { id: 'a2', name: 'Early Departure', type: 'Attendance', defaultSeverity: 'Moderate', isActive: true },
  { id: 'a3', name: 'Absent Without Leave', type: 'Attendance', defaultSeverity: 'Major', isActive: true },
  { id: 'a4', name: 'Missed Break', type: 'Attendance', defaultSeverity: 'Minor', isActive: true }
];

const DEFAULT_USERS: AppUser[] = [
  { 
    id: 'admin-1', 
    username: 'admin', 
    role: 'admin', 
    password: 'admin123',
    fullName: 'System Administrator',
    designation: 'Admin',
    phone: '+1234567890',
    email: 'admin@example.com',
    address: 'Head Office'
  },
  { 
    id: 'sup-1', 
    username: 'supervisor1', 
    role: 'supervisor', 
    password: 'sup123',
    fullName: 'John Supervisor',
    designation: 'Shift Supervisor',
    phone: '+1234567891',
    email: 'sup1@example.com',
    address: 'Factory Floor'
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
  // State for data loading status
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);

  // App state
  const [currentUser, setCurrentUser] = useState<AppUser | null>(null);
  const [users, setUsers] = useState<AppUser[]>(DEFAULT_USERS);
  const [view, setView] = useState<'dashboard' | 'form' | 'history' | 'admin' | 'profile' | 'performance' | 'reminders'>('dashboard');
  const [incidents, setIncidents] = useState<LocalIncidentRecord[]>([]);
  const [reminders, setReminders] = useState<LocalReminder[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES);
  const [severityScores, setSeverityScores] = useState<Record<Severity, number>>(DEFAULT_SEVERITY_SCORES);

  const [modalType, setModalType] = useState<'category' | 'employee' | 'user' | 'bulk' | 'reminder' | 'camera' | null>(null);
  const [bulkImportType, setBulkImportType] = useState<BulkType>('Staff');
  const [editingItem, setEditingItem] = useState<any>(null);

  // States for the Global Reminder Modal
  const [remRecurrence, setRemRecurrence] = useState<RecurrenceType>('once');
  const [remSelectedDays, setRemSelectedDays] = useState<number[]>([]);

  // Load data from Supabase on app start
  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      setDataError(null);
      
      try {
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

        // Update state with loaded data
        setUsers(usersData.length > 0 ? usersData : DEFAULT_USERS);
        setIncidents(incidentsData as LocalIncidentRecord[]);
        setReminders(remindersData as LocalReminder[]);
        setEmployees(employeesData);
        setCategories(categoriesData.length > 0 ? categoriesData : DEFAULT_CATEGORIES);
        
        if (scoresData) {
          setSeverityScores({
            Minor: scoresData.Minor,
            Moderate: scoresData.Moderate,
            Major: scoresData.Major,
            Critical: scoresData.Critical
          });
        }
        
        setCurrentUser(currentUserData);
        if (currentUserData) {
          setView('dashboard');
        }

        setIsDataLoaded(true);
      } catch (error) {
        console.error('Error loading data:', error);
        setDataError('Failed to load data from database. Please check your connection.');
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, []);

  // Save data to Supabase when state changes
  useEffect(() => {
    if (!isDataLoaded) return; // Don't save during initial load

    const saveData = async () => {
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
        console.error('Error saving data:', error);
        // Optionally show error to user
      }
    };

    const timeoutId = setTimeout(saveData, 500); // Debounce saves
    return () => clearTimeout(timeoutId);
  }, [currentUser, users, incidents, reminders, employees, categories, severityScores, isDataLoaded]);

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

  // --- Handlers ---
  const handleLogin = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const user = users.find(u => u.username === fd.get('username') && u.password === fd.get('password'));
    if (user) {
      setCurrentUser(user);
      setView('dashboard');
    } else {
      alert('Invalid credentials. Hint: admin / admin123');
    }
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
      const updatedUser = { ...currentUser, imageUrl: dataUrl };
      setUsers(users.map(u => u.id === currentUser.id ? updatedUser : u));
      setCurrentUser(updatedUser);
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setView('dashboard');
  };

  // Loading screen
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

  // Error screen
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

  // Login Screen
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
          <div className="p-8">
            <div className="text-center mb-8">
              <div className="mx-auto bg-blue-100 rounded-full p-4 w-16 h-16 flex items-center justify-center mb-4">
                <ShieldCheck className="h-8 w-8 text-blue-600" />
              </div>
              <h1 className="text-2xl font-bold text-slate-900 mb-2">CementPackPro</h1>
              <p className="text-slate-600">Performance Tracker</p>
            </div>
            
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Username</label>
                <input 
                  name="username" 
                  type="text" 
                  required 
                  className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter username"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Password</label>
                <input 
                  name="password" 
                  type="password" 
                  required 
                  className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter password"
                />
              </div>
              <button 
                type="submit" 
                className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
              >
                <LogIn size={20} /> Sign In
              </button>
            </form>
            
            <div className="mt-6 p-4 bg-blue-50 rounded-xl">
              <p className="text-sm text-blue-800 text-center">
                <strong>Hint:</strong> admin / admin123
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Main App
  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-blue-100 rounded-lg p-2">
              <Database className="h-6 w-6 text-blue-600" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">CementPackPro</h1>
              <p className="text-sm text-slate-600">Performance Tracker</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <Wifi className="h-4 w-4" />
              <span>Connected to Supabase</span>
            </div>
            <button 
              onClick={handleLogout}
              className="flex items-center gap-2 px-4 py-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors"
            >
              <LogOut size={18} /> Logout
            </button>
          </div>
        </div>
      </header>

      <div className="p-6">
        <div className="max-w-7xl mx-auto">
          {/* Dashboard View */}
          {view === 'dashboard' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <Card>
                  <div className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-slate-600">Total Incidents</p>
                        <p className="text-3xl font-bold text-slate-900 mt-1">{incidents.length}</p>
                      </div>
                      <div className="bg-blue-100 rounded-lg p-3">
                        <FileText className="h-6 w-6 text-blue-600" />
                      </div>
                    </div>
                  </div>
                </Card>
                
                <Card>
                  <div className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-slate-600">Active Employees</p>
                        <p className="text-3xl font-bold text-slate-900 mt-1">{employees.length}</p>
                      </div>
                      <div className="bg-green-100 rounded-lg p-3">
                        <Users className="h-6 w-6 text-green-600" />
                      </div>
                    </div>
                  </div>
                </Card>
                
                <Card>
                  <div className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-slate-600">Active Reminders</p>
                        <p className="text-3xl font-bold text-slate-900 mt-1">{analytics.activeReminders.length}</p>
                      </div>
                      <div className="bg-amber-100 rounded-lg p-3">
                        <Bell className="h-6 w-6 text-amber-600" />
                      </div>
                    </div>
                  </div>
                </Card>
                
                <Card>
                  <div className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-slate-600">Categories</p>
                        <p className="text-3xl font-bold text-slate-900 mt-1">{categories.length}</p>
                      </div>
                      <div className="bg-purple-100 rounded-lg p-3">
                        <Settings className="h-6 w-6 text-purple-600" />
                      </div>
                    </div>
                  </div>
                </Card>
              </div>
              
              <div className="text-center py-12 bg-white rounded-xl border border-slate-200">
                <Database className="h-16 w-16 text-green-500 mx-auto mb-4" />
                <h2 className="text-2xl font-bold text-slate-900 mb-2">Connected to Supabase</h2>
                <p className="text-slate-600 mb-6">All data is now stored in your Supabase database</p>
                <div className="flex justify-center gap-4">
                  <button 
                    onClick={() => setView('form')}
                    className="bg-blue-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-blue-700 transition-colors flex items-center gap-2"
                  >
                    <PlusCircle size={20} /> Add Incident
                  </button>
                  <button 
                    onClick={() => setView('history')}
                    className="bg-slate-100 text-slate-700 px-6 py-3 rounded-xl font-bold hover:bg-slate-200 transition-colors flex items-center gap-2"
                  >
                    <History size={20} /> View History
                  </button>
                </div>
              </div>
            </div>
          )}
          
          {/* Other views would go here */}
          {view !== 'dashboard' && (
            <div className="bg-white rounded-xl p-8 text-center">
              <h2 className="text-2xl font-bold text-slate-900 mb-4">View: {view}</h2>
              <p className="text-slate-600 mb-6">This view is not yet implemented in the Supabase version.</p>
              <button 
                onClick={() => setView('dashboard')}
                className="bg-blue-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-blue-700 transition-colors"
              >
                Back to Dashboard
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Render the app
const root = createRoot(document.getElementById('root')!);
root.render(<App />);