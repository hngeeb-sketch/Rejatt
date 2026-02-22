import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  ArrowDownLeft, 
  ArrowUpRight, 
  Users, 
  Wallet, 
  FileText, 
  Plus, 
  Trash2, 
  Search,
  ChevronRight,
  Scale,
  Calendar,
  CreditCard,
  Package,
  AlertCircle,
  Menu,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// --- Types ---
type Screen = 'dashboard' | 'inbound' | 'outbound' | 'suppliers' | 'finance' | 'logistics' | 'costs' | 'reports';

interface Supplier {
  id: number;
  name: string;
  tax_id: string;
  phone: string;
  notes: string;
}

interface ContainerCost {
  id: number;
  destination_name: string;
  material_type: string;
  cost_per_unit: number;
  quantity: number;
  date: string;
}

interface Logistic {
  id: number;
  transporter_name: string;
  type: 'inbound' | 'outbound';
  price: number;
  date: string;
  notes: string;
}

interface Transaction {
  id: number;
  type: 'inbound' | 'outbound';
  supplier_name?: string;
  destination_name?: string;
  material_type: string;
  weight: number;
  quantity: number;
  unit_price_kg?: number;
  unit_price_container?: number;
  total_amount?: number;
  date: string;
  doc_number: string;
  notes: string;
}

interface Payment {
  id: number;
  supplier_name: string;
  amount: number;
  date: string;
  method: string;
  reference: string;
}

interface DashboardStats {
  todayIn: number;
  todayInQty: number;
  todayOut: number;
  todayOutQty: number;
  totalDebt: number;
  byDestination: { destination_name: string; total: number; total_qty: number }[];
  bySupplier: { name: string; total_weight: number; total_qty: number; balance: number }[];
  logisticsSummary: { transporter_name: string; total_cost: number; trip_count: number }[];
  profitAnalysis: { date: string; destination_name: string; revenue: number; cost: number }[];
}

// --- Constants ---
const DESTINATIONS = ['נקודה ירוקה בע״מ', 'סייקל כלכלה מעגלית בע״מ', 'אחר'];

const MATERIALS_BY_DEST: Record<string, string[]> = {
  'נקודה ירוקה בע״מ': ['פלסטיק מעורב', 'פלסטיק גדול', 'פלסטיק קטן', 'פחיות', 'משטחי אלומיניום', 'זכוכית'],
  'סייקל כלכלה מעגלית בע״מ': ['פחיות', 'פלסטיק', 'זכוכית'],
  'אחר': ['פלסטיק', 'אלומיניום', 'זכוכית', 'נייר/קרטון']
};

const INBOUND_MATERIALS = ['פלסטיק מעורב', 'פלסטיק גדול', 'פלסטיק קטן', 'פחיות', 'אלומיניום', 'זכוכית', 'אחר'];

const CONVERSION_FACTORS: Record<string, number> = {
  'פלסטיק גדול': 25000,
  'פלסטיק קטן': 52000,
  'פחיות': 72000,
  'משטחי אלומיניום': 75000,
  'זכוכית': 3900
};

// --- Components ---

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [activeScreen, setActiveScreen] = useState<Screen>('dashboard');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [containerCosts, setContainerCosts] = useState<ContainerCost[]>([]);
  const [logistics, setLogistics] = useState<Logistic[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const [supRes, txRes, payRes, costRes, logRes, statRes] = await Promise.all([
        fetch('/api/suppliers'),
        fetch('/api/transactions'),
        fetch('/api/payments'),
        fetch('/api/container-costs'),
        fetch('/api/logistics'),
        fetch('/api/stats/dashboard')
      ]);
      setSuppliers(await supRes.json());
      setTransactions(await txRes.json());
      setPayments(await payRes.json());
      setContainerCosts(await costRes.json());
      setLogistics(await logRes.json());
      setStats(await statRes.json());
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const renderScreen = () => {
    switch (activeScreen) {
      case 'dashboard': return <Dashboard stats={stats} transactions={transactions} />;
      case 'inbound': return <InboundScreen suppliers={suppliers} refresh={fetchData} transactions={transactions.filter(t => t.type === 'inbound')} />;
      case 'outbound': return <OutboundScreen refresh={fetchData} transactions={transactions.filter(t => t.type === 'outbound')} />;
      case 'suppliers': return <SuppliersScreen suppliers={suppliers} refresh={fetchData} />;
      case 'finance': return <FinanceScreen suppliers={suppliers} payments={payments} refresh={fetchData} />;
      case 'logistics': return <LogisticsScreen logistics={logistics} refresh={fetchData} />;
      case 'costs': return <CostsScreen containerCosts={containerCosts} refresh={fetchData} />;
      case 'reports': return <ReportsScreen transactions={transactions} suppliers={suppliers} containerCosts={containerCosts} />;
      default: return <Dashboard stats={stats} transactions={transactions} />;
    }
  };

  if (!isAuthenticated) {
    return <LandingPage onEnter={() => setIsAuthenticated(true)} />;
  }

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-stone-50 text-stone-900 font-sans">
      {/* Mobile Header */}
      <header className="md:hidden bg-emerald-900 text-white p-4 flex items-center justify-between sticky top-0 z-50 shadow-md">
        <h1 className="text-lg font-bold flex items-center gap-2">
          <Package className="text-emerald-400" size={20} />
          תחנת ג׳ת
        </h1>
        <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="p-2 hover:bg-emerald-800 rounded-lg transition-colors">
          {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </header>

      {/* Sidebar (Desktop) / Mobile Menu Overlay */}
      <AnimatePresence>
        {(isMobileMenuOpen || window.innerWidth >= 768) && (
          <motion.aside 
            initial={window.innerWidth < 768 ? { x: '100%' } : false}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className={`
              fixed md:sticky top-0 right-0 z-40
              w-64 bg-emerald-900 text-white flex flex-col h-screen
              ${isMobileMenuOpen ? 'block' : 'hidden md:flex'}
            `}
          >
            <div className="p-6 border-b border-emerald-800 hidden md:block">
              <h1 className="text-xl font-bold flex items-center gap-2">
                <Package className="text-emerald-400" />
                תחנת ג׳ת
              </h1>
              <p className="text-xs text-emerald-400 mt-1 opacity-70">ניהול תפעולי וכספי</p>
            </div>
            
            <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
              {[
                { id: 'dashboard', icon: <LayoutDashboard size={20}/>, label: 'דשבורד' },
                { id: 'inbound', icon: <ArrowDownLeft size={20}/>, label: 'הובלות נכנסות' },
                { id: 'outbound', icon: <ArrowUpRight size={20}/>, label: 'הובלות יוצאות' },
                { id: 'suppliers', icon: <Users size={20}/>, label: 'ספקים וקבלנים' },
                { id: 'finance', icon: <Wallet size={20}/>, label: 'כספים ותשלומים' },
                { id: 'logistics', icon: <Scale size={20}/>, label: 'ניהול הובלות' },
                { id: 'costs', icon: <CreditCard size={20}/>, label: 'ניהול עלויות' },
                { id: 'reports', icon: <FileText size={20}/>, label: 'דוחות' },
              ].map((item) => (
                <NavItem 
                  key={item.id}
                  active={activeScreen === item.id} 
                  onClick={() => {
                    setActiveScreen(item.id as Screen);
                    setIsMobileMenuOpen(false);
                  }} 
                  icon={item.icon} 
                  label={item.label} 
                />
              ))}
            </nav>

            <div className="p-4 border-t border-emerald-800 text-xs text-emerald-500">
              v2.1.0 | חוק הפיקדון
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Mobile Overlay Backdrop */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-30 md:hidden" 
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Main Content */}
      <main className="flex-1 overflow-x-hidden p-4 md:p-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeScreen}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {renderScreen()}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Mobile Bottom Navigation (Optional but good for UX) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-stone-200 flex justify-around p-2 z-50">
        <MobileTab active={activeScreen === 'dashboard'} onClick={() => setActiveScreen('dashboard')} icon={<LayoutDashboard size={20}/>} label="בית" />
        <MobileTab active={activeScreen === 'inbound'} onClick={() => setActiveScreen('inbound')} icon={<ArrowDownLeft size={20}/>} label="נכנס" />
        <MobileTab active={activeScreen === 'outbound'} onClick={() => setActiveScreen('outbound')} icon={<ArrowUpRight size={20}/>} label="יוצא" />
        <MobileTab active={activeScreen === 'reports'} onClick={() => setActiveScreen('reports')} icon={<FileText size={20}/>} label="דוחות" />
      </nav>
      {/* Spacer for bottom nav */}
      <div className="h-16 md:hidden" />
    </div>
  );
}

// --- Landing Page ---
function LandingPage({ onEnter }: { onEnter: () => void }) {
  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 font-sans overflow-x-hidden">
      {/* Navigation */}
      <nav className="p-6 flex justify-between items-center max-w-7xl mx-auto">
        <div className="flex items-center gap-2">
          <Package className="text-emerald-600" size={32} />
          <span className="text-2xl font-bold tracking-tight">תחנת ג׳ת</span>
        </div>
        <button 
          onClick={onEnter}
          className="bg-emerald-900 text-white px-6 py-2 rounded-full font-bold hover:bg-emerald-800 transition-all shadow-lg"
        >
          כניסה למערכת
        </button>
      </nav>

      {/* Hero Section */}
      <section className="px-6 py-20 md:py-32 max-w-7xl mx-auto text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <h1 className="text-5xl md:text-7xl font-bold leading-tight mb-6">
            ניהול חכם לתחנת <br />
            <span className="text-emerald-600">מיחזור ופיקדון</span>
          </h1>
          <p className="text-xl text-stone-500 max-w-2xl mx-auto mb-10">
            המערכת המתקדמת ביותר לניהול לוגיסטי וכספי של תחנות איסוף. 
            מעקב משקלים, ניהול ספקים, וחישובי רווחיות בזמן אמת.
          </p>
          <div className="flex flex-col md:flex-row gap-4 justify-center">
            <button 
              onClick={onEnter}
              className="bg-emerald-600 text-white px-10 py-4 rounded-2xl text-lg font-bold hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-200"
            >
              התחל עכשיו חינם
            </button>
            <button className="bg-white border border-stone-200 px-10 py-4 rounded-2xl text-lg font-bold hover:bg-stone-50 transition-all">
              צפה בדמו
            </button>
          </div>
        </motion.div>
      </section>

      {/* Features Grid */}
      <section className="bg-white py-24 border-y border-stone-200">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold mb-4">כל מה שאתה צריך במקום אחד</h2>
            <div className="w-20 h-1 bg-emerald-600 mx-auto rounded-full" />
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
            <FeatureCard 
              icon={<Scale className="text-emerald-600" size={32} />}
              title="ניהול לוגיסטי"
              description="מעקב מלא אחרי הובלות נכנסות ויוצאות, שקילות ותעודות משלוח."
            />
            <FeatureCard 
              icon={<Wallet className="text-emerald-600" size={32} />}
              title="בקרה כספית"
              description="ניהול חובות ספקים, תשלומים ויתרות בזמן אמת."
            />
            <FeatureCard 
              icon={<FileText className="text-emerald-600" size={32} />}
              title="דוחות רווחיות"
              description="חישוב אוטומטי של רווח נקי לפי מפתחות המרה ועלויות רכש."
            />
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-24 px-6 max-w-7xl mx-auto">
        <div className="glass-card p-12 grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
          <div>
            <p className="text-4xl font-bold text-emerald-600 mb-2">100%</p>
            <p className="text-stone-500 font-bold">דיוק בחישובים</p>
          </div>
          <div>
            <p className="text-4xl font-bold text-emerald-600 mb-2">24/7</p>
            <p className="text-stone-500 font-bold">זמינות מכל מכשיר</p>
          </div>
          <div>
            <p className="text-4xl font-bold text-emerald-600 mb-2">0</p>
            <p className="text-stone-500 font-bold">ניירת מיותרת</p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-stone-900 text-stone-400 py-12 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center gap-2 text-white">
            <Package size={24} />
            <span className="text-xl font-bold">תחנת ג׳ת</span>
          </div>
          <p className="text-sm">© 2026 כל הזכויות שמורות לתחנת ג׳ת - ניהול חכם</p>
          <div className="flex gap-6">
            <a href="#" className="hover:text-white transition-colors">תנאי שימוש</a>
            <a href="#" className="hover:text-white transition-colors">פרטיות</a>
          </div>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode, title: string, description: string }) {
  return (
    <div className="space-y-4">
      <div className="w-16 h-16 bg-emerald-50 rounded-2xl flex items-center justify-center mb-6">
        {icon}
      </div>
      <h3 className="text-xl font-bold">{title}</h3>
      <p className="text-stone-500 leading-relaxed">{description}</p>
    </div>
  );
}

function MobileTab({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) {
  return (
    <button 
      onClick={onClick}
      className={`flex flex-col items-center gap-1 p-2 transition-colors ${active ? 'text-emerald-600' : 'text-stone-400'}`}
    >
      {icon}
      <span className="text-[10px] font-bold">{label}</span>
    </button>
  );
}

function NavItem({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string, key?: string }) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
        active ? 'bg-emerald-700 text-white shadow-lg' : 'text-emerald-300 hover:bg-emerald-800/50'
      }`}
    >
      {icon}
      <span className="font-medium">{label}</span>
    </button>
  );
}

// --- Dashboard ---
function Dashboard({ stats, transactions }: { stats: DashboardStats | null, transactions: Transaction[] }) {
  return (
    <div className="space-y-8">
      <header>
        <h2 className="text-3xl font-bold">שלום, מנהל</h2>
        <p className="text-stone-500">סקירה כללית של התחנה להיום</p>
      </header>

      <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        <StatCard 
          label="כניסות היום" 
          value={stats?.todayIn ? `${stats.todayIn.toLocaleString()} ק"ג` : `${stats?.todayInQty.toLocaleString() || 0} יח'`} 
          subValue={stats?.todayIn && stats?.todayInQty ? `${stats.todayInQty.toLocaleString()} יח'` : undefined}
          icon={<ArrowDownLeft className="text-blue-500" size={18}/>} 
        />
        <StatCard 
          label="יציאות היום" 
          value={stats?.todayOut ? `${stats.todayOut.toLocaleString()} ק"ג` : `${stats?.todayOutQty.toLocaleString() || 0} יח'`} 
          subValue={stats?.todayOut && stats?.todayOutQty ? `${stats.todayOutQty.toLocaleString()} יח'` : undefined}
          icon={<ArrowUpRight className="text-orange-500" size={18}/>} 
        />
        <StatCard 
          label="יתרת חוב" 
          value={stats?.totalDebt !== undefined ? (stats.totalDebt < 0 ? `+₪${Math.abs(stats.totalDebt).toLocaleString()}` : `₪${stats.totalDebt.toLocaleString()}`) : '₪0'} 
          valueClassName={stats?.totalDebt !== undefined && stats.totalDebt < 0 ? 'text-emerald-600' : 'text-red-500'}
          icon={<Wallet className={stats?.totalDebt !== undefined && stats.totalDebt < 0 ? 'text-emerald-500' : 'text-red-500'} size={18}/>} 
        />
        <StatCard label="יעדים פעילים" value={stats?.byDestination.length.toString() || '0'} icon={<ChevronRight className="text-emerald-500" size={18}/>} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="glass-card p-6">
          <h3 className="text-lg font-bold mb-4">ניתוח רווח/הפסד (לפי יעד ותאריך)</h3>
          <div className="space-y-4">
            {stats?.profitAnalysis.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between p-3 bg-stone-50 rounded-lg">
                <div>
                  <p className="font-bold text-sm">{item.destination_name}</p>
                  <p className="text-xs text-stone-400">{item.date}</p>
                </div>
                <div className="text-left">
                  <p className="text-xs text-stone-500">הכנסה: ₪{item.revenue.toLocaleString()}</p>
                  <p className="text-xs text-stone-500">עלות רכש: ₪{item.cost.toLocaleString()}</p>
                  <p className={`font-bold text-sm ${(item.revenue - item.cost) >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                    רווח: ₪{(item.revenue - item.cost).toLocaleString()}
                  </p>
                </div>
              </div>
            ))}
            {(!stats?.profitAnalysis || stats.profitAnalysis.length === 0) && (
              <p className="text-sm text-stone-400 text-center py-4">אין נתוני רווח/הפסד להצגה</p>
            )}
          </div>
        </div>

        <div className="glass-card p-6">
          <h3 className="text-lg font-bold mb-4">סיכום עלויות הובלה (לוגיסטיקה)</h3>
          <div className="space-y-4">
            {stats?.logisticsSummary.map(log => (
              <div key={log.transporter_name} className="flex items-center justify-between p-3 border-b border-stone-100 last:border-0">
                <div>
                  <span className="font-bold text-sm block">{log.transporter_name}</span>
                  <span className="text-xs text-stone-400">{log.trip_count} הובלות</span>
                </div>
                <div className="text-left">
                  <p className="font-mono text-sm font-bold text-red-500">₪{log.total_cost.toLocaleString()}</p>
                </div>
              </div>
            ))}
            {(!stats?.logisticsSummary || stats.logisticsSummary.length === 0) && (
              <p className="text-sm text-stone-400 text-center py-4">אין נתוני הובלות להצגה</p>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="glass-card p-6">
          <h3 className="text-lg font-bold mb-4">משלוחים אחרונים</h3>
          <div className="space-y-4">
            {transactions.slice(0, 5).map(tx => (
              <div key={tx.id} className="flex items-center justify-between p-3 bg-stone-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-full ${tx.type === 'inbound' ? 'bg-blue-100 text-blue-600' : 'bg-orange-100 text-orange-600'}`}>
                    {tx.type === 'inbound' ? <ArrowDownLeft size={16}/> : <ArrowUpRight size={16}/>}
                  </div>
                  <div>
                    <p className="font-bold text-sm">{tx.supplier_name || tx.destination_name}</p>
                    <p className="text-xs text-stone-400">{tx.material_type} | {tx.date}</p>
                  </div>
                </div>
                <div className="text-left">
                  {tx.weight > 0 && <p className="font-mono font-bold text-sm">{tx.weight.toLocaleString()} ק"ג</p>}
                  {tx.quantity > 0 && <p className="font-mono text-xs text-stone-500">{tx.quantity.toLocaleString()} יח'</p>}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-card p-6">
          <h3 className="text-lg font-bold mb-4">סיכום לפי ספקים (כניסות)</h3>
          <div className="space-y-4">
            {stats?.bySupplier.map(sup => (
              <div key={sup.name} className="flex items-center justify-between p-3 border-b border-stone-100 last:border-0">
                <div>
                  <span className="font-bold text-sm block">{sup.name}</span>
                  <span className={`text-xs font-bold ${sup.balance > 0 ? 'text-red-500' : 'text-emerald-600'}`}>
                    יתרה: {sup.balance < 0 ? '+' : ''}₪{Math.abs(sup.balance).toLocaleString()}
                  </span>
                </div>
                <div className="text-left">
                  <p className="font-mono text-sm font-bold">{sup.total_weight.toLocaleString()} ק"ג</p>
                  <p className="font-mono text-xs text-stone-500">{sup.total_qty.toLocaleString()} יח'</p>
                </div>
              </div>
            ))}
            {(!stats?.bySupplier || stats.bySupplier.length === 0) && (
              <p className="text-sm text-stone-400 text-center py-4">אין נתוני ספקים להצגה</p>
            )}
          </div>
        </div>
      </div>

      <div className="glass-card p-6">
        <h3 className="text-lg font-bold mb-4">חלוקת משקלים ליעדים (יציאות)</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {stats?.byDestination.map(dest => (
            <div key={dest.destination_name} className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="font-bold">{dest.destination_name}</span>
                <div className="text-left">
                  <span className="font-bold block">{dest.total.toLocaleString()} ק"ג</span>
                  <span className="text-xs text-stone-500">{dest.total_qty.toLocaleString()} יח'</span>
                </div>
              </div>
              <div className="h-2 bg-stone-100 rounded-full overflow-hidden">
                <div 
                  className="bg-emerald-500 h-full" 
                  style={{ width: `${Math.min((dest.total / (stats.todayOut || 1)) * 100, 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, subValue, icon, valueClassName }: { label: string, value: string, subValue?: string, icon: React.ReactNode, valueClassName?: string }) {
  return (
    <div className="glass-card p-4 md:p-6 flex items-center gap-3 md:gap-4">
      <div className="p-2 md:p-3 bg-white rounded-xl md:rounded-2xl shadow-sm border border-stone-100">
        {icon}
      </div>
      <div>
        <p className="text-[10px] md:text-xs text-stone-500 font-medium">{label}</p>
        <p className={`text-sm md:text-xl font-bold leading-tight ${valueClassName || ''}`}>{value}</p>
        {subValue && <p className="text-[10px] md:text-xs text-stone-400 font-mono">{subValue}</p>}
      </div>
    </div>
  );
}

// --- Inbound Screen ---
function InboundScreen({ suppliers, refresh, transactions }: { suppliers: Supplier[], refresh: () => void, transactions: Transaction[] }) {
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    entity_id: '',
    material_type: INBOUND_MATERIALS[0],
    weight: '',
    quantity: '',
    unit_price_kg: '',
    unit_price_container: '',
    date: new Date().toISOString().split('T')[0],
    doc_number: '',
    notes: ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          type: 'inbound',
          weight: Number(formData.weight) || 0,
          quantity: Number(formData.quantity) || 0,
          unit_price_kg: Number(formData.unit_price_kg) || 0,
          unit_price_container: Number(formData.unit_price_container) || 0,
          entity_id: Number(formData.entity_id)
        })
      });
      
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'שגיאה בשמירת ההובלה');
      }

      setShowForm(false);
      setFormData({
        ...formData,
        weight: '',
        quantity: '',
        unit_price_kg: '',
        unit_price_container: '',
        doc_number: '',
        notes: ''
      });
      refresh();
      alert('ההובלה נשמרה בהצלחה');
    } catch (error: any) {
      console.error(error);
      alert('שגיאה: ' + error.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <ArrowDownLeft className="text-blue-500" />
          הובלות נכנסות
        </h2>
        <button 
          onClick={() => setShowForm(!showForm)}
          className="bg-emerald-600 text-white px-4 py-2 rounded-xl flex items-center gap-2 hover:bg-emerald-700 shadow-md"
        >
          <Plus size={20}/>
          הובלה חדשה
        </button>
      </div>

      {showForm && (
        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} className="glass-card p-6 overflow-hidden">
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-stone-500">ספק / קבלן</label>
              <select 
                className="w-full" 
                value={formData.entity_id} 
                onChange={e => setFormData({...formData, entity_id: e.target.value})}
                required
              >
                <option value="">בחר ספק...</option>
                {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-stone-500">סוג חומר</label>
              <select className="w-full" value={formData.material_type} onChange={e => setFormData({...formData, material_type: e.target.value})}>
                {INBOUND_MATERIALS.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-stone-500">משקל נטו (ק"ג)</label>
              <input type="number" step="0.1" className="w-full" value={formData.weight} onChange={e => setFormData({...formData, weight: e.target.value})} />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-stone-500">כמות מיכלים</label>
              <input type="number" className="w-full" value={formData.quantity} onChange={e => setFormData({...formData, quantity: e.target.value})} placeholder="0" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-stone-500">מחיר לק"ג (₪)</label>
              <input type="number" step="0.01" className="w-full" value={formData.unit_price_kg} onChange={e => setFormData({...formData, unit_price_kg: e.target.value})} placeholder="0.00" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-stone-500">מחיר למיכל (₪)</label>
              <input type="number" step="0.01" className="w-full" value={formData.unit_price_container} onChange={e => setFormData({...formData, unit_price_container: e.target.value})} placeholder="0.00" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-stone-500">תאריך</label>
              <input type="date" className="w-full" value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} required />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-stone-500">מספר תעודה</label>
              <input type="text" className="w-full" value={formData.doc_number} onChange={e => setFormData({...formData, doc_number: e.target.value})} />
            </div>
            <div className="md:col-span-3 p-4 bg-emerald-50 rounded-xl flex justify-between items-center border border-emerald-100 mt-2">
              <div>
                <p className="text-xs text-emerald-600 font-bold uppercase">סה"כ סכום לתשלום (משוער)</p>
                <p className="text-2xl font-bold text-emerald-900">
                  ₪{((Number(formData.weight) || 0) * (Number(formData.unit_price_kg) || 0) + (Number(formData.quantity) || 0) * (Number(formData.unit_price_container) || 0)).toLocaleString()}
                </p>
              </div>
              <button type="submit" className="bg-emerald-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-emerald-700 shadow-md transition-all">
                שמור הובלה
              </button>
            </div>
          </form>
        </motion.div>
      )}

      <div className="glass-card overflow-x-auto">
        <table className="w-full text-right min-w-[800px]">
          <thead className="bg-stone-50 text-stone-500 text-xs uppercase">
            <tr>
              <th className="px-6 py-4">תאריך</th>
              <th className="px-6 py-4">ספק</th>
              <th className="px-6 py-4">חומר</th>
              <th className="px-6 py-4">משקל / כמות</th>
              <th className="px-6 py-4">סכום</th>
              <th className="px-6 py-4">תעודה</th>
              <th className="px-6 py-4"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {transactions.map(tx => (
              <tr key={tx.id} className="hover:bg-stone-50 transition-colors">
                <td className="px-6 py-4 text-sm font-mono">{tx.date}</td>
                <td className="px-6 py-4 font-bold">{tx.supplier_name || tx.destination_name}</td>
                <td className="px-6 py-4 text-sm">{tx.material_type}</td>
                <td className="px-6 py-4 font-mono">
                  {tx.weight > 0 && <span>{tx.weight.toLocaleString()} ק"ג</span>}
                  {tx.weight > 0 && tx.quantity > 0 && <span className="mx-1">|</span>}
                  {tx.quantity > 0 && <span>{tx.quantity.toLocaleString()} יח'</span>}
                </td>
                <td className="px-6 py-4 text-emerald-600 font-bold">₪{tx.total_amount?.toLocaleString() || 0}</td>
                <td className="px-6 py-4 text-xs text-stone-400">{tx.doc_number || '-'}</td>
                <td className="px-6 py-4">
                   <button onClick={async () => { if(confirm('למחוק?')) { await fetch(`/api/transactions/${tx.id}`, {method:'DELETE'}); refresh(); } }} className="text-stone-300 hover:text-red-500"><Trash2 size={16}/></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// --- Outbound Screen ---
function OutboundScreen({ refresh, transactions }: { refresh: () => void, transactions: Transaction[] }) {
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    destination_name: DESTINATIONS[0],
    material_type: MATERIALS_BY_DEST[DESTINATIONS[0]][0],
    weight: '',
    quantity: '',
    unit_price_kg: '',
    unit_price_container: '',
    date: new Date().toISOString().split('T')[0],
    doc_number: '',
    notes: ''
  });

  useEffect(() => {
    const fetchLatestPrices = async () => {
      try {
        // Fetch latest cost (purchase price)
        const costRes = await fetch('/api/container-costs');
        const costs: ContainerCost[] = await costRes.json();
        const latestCost = costs.find(c => c.destination_name === formData.destination_name);
        
        // Fetch latest sales price from transactions
        const latestSalesPrice = transactions
          .filter(t => t.type === 'outbound' && t.destination_name === formData.destination_name && (t.unit_price_container || 0) > 0)
          .sort((a, b) => b.date.localeCompare(a.date))[0];

        setFormData(prev => ({ 
          ...prev, 
          unit_price_container: latestSalesPrice ? latestSalesPrice.unit_price_container?.toString() || '' : (latestCost ? latestCost.cost_per_unit.toString() : '')
        }));
      } catch (err) {
        console.error('Failed to fetch latest prices', err);
      }
    };
    
    if (formData.destination_name === 'סייקל כלכלה מעגלית בע״מ') {
      setFormData(prev => ({ ...prev, unit_price_container: '0.33' }));
    } else {
      fetchLatestPrices();
    }
  }, [formData.destination_name]);

  const calculateQuantity = (weight: string, material: string, dest: string) => {
    if (dest === 'נקודה ירוקה בע״מ') {
      const factor = CONVERSION_FACTORS[material];
      if (factor) {
        const w = Number(weight) || 0;
        return Math.round((w / 1000) * factor).toString();
      }
    }
    return formData.quantity;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          type: 'outbound',
          weight: Number(formData.weight) || 0,
          quantity: Number(formData.quantity) || 0,
          unit_price_kg: Number(formData.unit_price_kg) || 0,
          unit_price_container: Number(formData.unit_price_container) || 0
        })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'שגיאה בשמירת ההובלה');
      }

      setShowForm(false);
      setFormData({
        ...formData,
        weight: '',
        quantity: '',
        unit_price_kg: '',
        unit_price_container: '',
        doc_number: '',
        notes: ''
      });
      refresh();
      alert('ההובלה נשמרה בהצלחה');
    } catch (error: any) {
      console.error(error);
      alert('שגיאה: ' + error.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <ArrowUpRight className="text-orange-500" />
          הובלות יוצאות
        </h2>
        <button 
          onClick={() => setShowForm(!showForm)}
          className="bg-emerald-600 text-white px-4 py-2 rounded-xl flex items-center gap-2 hover:bg-emerald-700 shadow-md"
        >
          <Plus size={20}/>
          הובלה חדשה
        </button>
      </div>

      {showForm && (
        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} className="glass-card p-6 overflow-hidden">
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-stone-500">יעד</label>
              <select 
                className="w-full" 
                value={formData.destination_name} 
                onChange={e => {
                  const dest = e.target.value;
                  const mat = MATERIALS_BY_DEST[dest][0];
                  const qty = calculateQuantity(formData.weight, mat, dest);
                  setFormData({...formData, destination_name: dest, material_type: mat, quantity: qty});
                }}
              >
                {DESTINATIONS.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-stone-500">סוג חומר</label>
              <select 
                className="w-full" 
                value={formData.material_type} 
                onChange={e => {
                  const mat = e.target.value;
                  const qty = calculateQuantity(formData.weight, mat, formData.destination_name);
                  setFormData({...formData, material_type: mat, quantity: qty});
                }}
              >
                {MATERIALS_BY_DEST[formData.destination_name].map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-stone-500">משקל נטו (ק"ג)</label>
              <input 
                type="number" 
                step="0.1" 
                className="w-full" 
                value={formData.weight} 
                onChange={e => {
                  const w = e.target.value;
                  const qty = calculateQuantity(w, formData.material_type, formData.destination_name);
                  setFormData({...formData, weight: w, quantity: qty});
                }} 
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-stone-500 flex justify-between">
                <span>כמות מיכלים</span>
                {formData.destination_name === 'נקודה ירוקה בע״מ' && CONVERSION_FACTORS[formData.material_type] && (
                  <span className="text-[10px] text-emerald-600 font-bold">חישוב אוטומטי פעיל</span>
                )}
              </label>
              <input type="number" className="w-full" value={formData.quantity} onChange={e => setFormData({...formData, quantity: e.target.value})} placeholder="0" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-stone-500">מחיר לק"ג (₪)</label>
              <input type="number" step="0.01" className="w-full" value={formData.unit_price_kg} onChange={e => setFormData({...formData, unit_price_kg: e.target.value})} placeholder="0.00" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-stone-500">מחיר למיכל (₪)</label>
              <input type="number" step="0.01" className="w-full" value={formData.unit_price_container} onChange={e => setFormData({...formData, unit_price_container: e.target.value})} placeholder="0.00" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-stone-500">תאריך</label>
              <input type="date" className="w-full" value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} required />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-stone-500">מספר תעודה</label>
              <input type="text" className="w-full" value={formData.doc_number} onChange={e => setFormData({...formData, doc_number: e.target.value})} />
            </div>
            <div className="md:col-span-3 p-4 bg-emerald-50 rounded-xl flex justify-between items-center border border-emerald-100 mt-2">
              <div>
                <p className="text-xs text-emerald-600 font-bold uppercase">סה"כ סכום לתשלום (משוער)</p>
                <p className="text-2xl font-bold text-emerald-900">
                  ₪{((Number(formData.weight) || 0) * (Number(formData.unit_price_kg) || 0) + (Number(formData.quantity) || 0) * (Number(formData.unit_price_container) || 0)).toLocaleString()}
                </p>
              </div>
              <button type="submit" className="bg-emerald-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-emerald-700 shadow-md transition-all">
                שמור הובלה
              </button>
            </div>
          </form>
        </motion.div>
      )}

      <div className="glass-card overflow-x-auto">
        <table className="w-full text-right min-w-[800px]">
          <thead className="bg-stone-50 text-stone-500 text-xs uppercase">
            <tr>
              <th className="px-6 py-4">תאריך</th>
              <th className="px-6 py-4">יעד</th>
              <th className="px-6 py-4">חומר</th>
              <th className="px-6 py-4">משקל / כמות</th>
              <th className="px-6 py-4">סכום</th>
              <th className="px-6 py-4">תעודה</th>
              <th className="px-6 py-4"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {transactions.map(tx => (
              <tr key={tx.id} className="hover:bg-stone-50 transition-colors">
                <td className="px-6 py-4 text-sm font-mono">{tx.date}</td>
                <td className="px-6 py-4 font-bold text-orange-600">{tx.destination_name}</td>
                <td className="px-6 py-4 text-sm">{tx.material_type}</td>
                <td className="px-6 py-4 font-mono">
                  {tx.weight > 0 && <span>{tx.weight.toLocaleString()} ק"ג</span>}
                  {tx.weight > 0 && tx.quantity > 0 && <span className="mx-1">|</span>}
                  {tx.quantity > 0 && <span>{tx.quantity.toLocaleString()} יח'</span>}
                </td>
                <td className="px-6 py-4 text-emerald-600 font-bold">₪{tx.total_amount?.toLocaleString() || 0}</td>
                <td className="px-6 py-4 text-xs text-stone-400">{tx.doc_number || '-'}</td>
                <td className="px-6 py-4">
                   <button onClick={async () => { if(confirm('למחוק?')) { await fetch(`/api/transactions/${tx.id}`, {method:'DELETE'}); refresh(); } }} className="text-stone-300 hover:text-red-500"><Trash2 size={16}/></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// --- Logistics Screen ---
function LogisticsScreen({ logistics, refresh }: { logistics: Logistic[], refresh: () => void }) {
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    transporter_name: '',
    type: 'inbound',
    price: '',
    date: new Date().toISOString().split('T')[0],
    notes: ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch('/api/logistics', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...formData, price: Number(formData.price) })
    });
    setFormData({ transporter_name: '', type: 'inbound', price: '', date: new Date().toISOString().split('T')[0], notes: '' });
    setShowForm(false);
    refresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <Scale className="text-emerald-600" />
          ניהול הובלות (לוגיסטיקה)
        </h2>
        <button onClick={() => setShowForm(!showForm)} className="bg-emerald-600 text-white px-4 py-2 rounded-xl flex items-center gap-2">
          <Plus size={20}/> הובלה חדשה
        </button>
      </div>

      {showForm && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-6">
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input placeholder="שם מוביל" className="w-full" value={formData.transporter_name} onChange={e => setFormData({...formData, transporter_name: e.target.value})} required />
            <select className="w-full" value={formData.type} onChange={e => setFormData({...formData, type: e.target.value as any})}>
              <option value="inbound">הובלה נכנסת</option>
              <option value="outbound">הובלה יוצאת</option>
            </select>
            <input type="number" placeholder="מחיר הובלה" className="w-full" value={formData.price} onChange={e => setFormData({...formData, price: e.target.value})} required />
            <input type="date" className="w-full" value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} required />
            <input placeholder="הערות" className="w-full md:col-span-2" value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} />
            <button type="submit" className="md:col-span-3 bg-emerald-600 text-white py-2 rounded-xl">שמור הובלה</button>
          </form>
        </motion.div>
      )}

      <div className="glass-card overflow-x-auto">
        <table className="w-full text-right min-w-[600px]">
          <thead className="bg-stone-50 text-stone-500 text-xs uppercase">
            <tr>
              <th className="px-6 py-4">תאריך</th>
              <th className="px-6 py-4">מוביל</th>
              <th className="px-6 py-4">סוג</th>
              <th className="px-6 py-4">מחיר</th>
              <th className="px-6 py-4"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {logistics.map(log => (
              <tr key={log.id}>
                <td className="px-6 py-4 text-sm">{log.date}</td>
                <td className="px-6 py-4 font-bold">{log.transporter_name}</td>
                <td className="px-6 py-4 text-xs">{log.type === 'inbound' ? 'נכנסת' : 'יוצאת'}</td>
                <td className="px-6 py-4 font-mono font-bold">₪{log.price.toLocaleString()}</td>
                <td className="px-6 py-4">
                  <button onClick={async () => { if(confirm('למחוק?')) { await fetch(`/api/logistics/${log.id}`, {method:'DELETE'}); refresh(); } }} className="text-stone-300 hover:text-red-500"><Trash2 size={16}/></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// --- Costs Screen ---
function CostsScreen({ containerCosts, refresh }: { containerCosts: ContainerCost[], refresh: () => void }) {
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    destination_name: DESTINATIONS[0],
    material_type: MATERIALS_BY_DEST[DESTINATIONS[0]][0],
    cost_per_unit: '',
    quantity: '',
    date: new Date().toISOString().split('T')[0]
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/container-costs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          ...formData, 
          cost_per_unit: Number(formData.cost_per_unit),
          quantity: Number(formData.quantity) || 0
        })
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'שגיאה בשמירת הנתונים');
      }

      setFormData({ 
        destination_name: DESTINATIONS[0], 
        material_type: MATERIALS_BY_DEST[DESTINATIONS[0]][0],
        cost_per_unit: '', 
        quantity: '', 
        date: new Date().toISOString().split('T')[0] 
      });
      setShowForm(false);
      refresh();
      alert('העלות עודכנה בהצלחה');
    } catch (error: any) {
      console.error(error);
      alert('שגיאה: ' + error.message);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('האם למחוק את העלות הזו?')) return;
    try {
      const res = await fetch(`/api/container-costs/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('שגיאה במחיקה');
      refresh();
    } catch (error: any) {
      alert(error.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <CreditCard className="text-emerald-600" />
          ניהול עלויות מיכלים (רכש)
        </h2>
        <button onClick={() => setShowForm(!showForm)} className="bg-emerald-600 text-white px-4 py-2 rounded-xl flex items-center gap-2">
          <Plus size={20}/> עדכון עלות
        </button>
      </div>

      {showForm && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-6">
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-stone-500">יעד</label>
              <select className="w-full" value={formData.destination_name} onChange={e => {
                const dest = e.target.value;
                setFormData({...formData, destination_name: dest, material_type: MATERIALS_BY_DEST[dest][0]});
              }}>
                {DESTINATIONS.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-stone-500">סוג חומר</label>
              <select className="w-full" value={formData.material_type} onChange={e => setFormData({...formData, material_type: e.target.value})}>
                {MATERIALS_BY_DEST[formData.destination_name].map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-stone-500">כמות שנרכשה</label>
              <input type="number" placeholder="כמות" className="w-full" value={formData.quantity} onChange={e => setFormData({...formData, quantity: e.target.value})} />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-stone-500">עלות למיכל (₪)</label>
              <input type="number" step="0.01" placeholder="0.00" className="w-full" value={formData.cost_per_unit} onChange={e => setFormData({...formData, cost_per_unit: e.target.value})} required />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-stone-500">תאריך</label>
              <input type="date" className="w-full" value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} required />
            </div>
            <button type="submit" className="md:col-span-5 bg-emerald-600 text-white py-2 rounded-xl font-bold">שמור עלות ועדכן מלאי</button>
          </form>
        </motion.div>
      )}

      <div className="glass-card overflow-x-auto">
        <table className="w-full text-right min-w-[800px]">
          <thead className="bg-stone-50 text-stone-500 text-xs uppercase">
            <tr>
              <th className="px-6 py-4">תאריך</th>
              <th className="px-6 py-4">יעד</th>
              <th className="px-6 py-4">סוג חומר</th>
              <th className="px-6 py-4">כמות</th>
              <th className="px-6 py-4">עלות למיכל</th>
              <th className="px-6 py-4">סה"כ עלות</th>
              <th className="px-6 py-4"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {containerCosts.map(cost => (
              <tr key={cost.id} className="hover:bg-stone-50 transition-colors">
                <td className="px-6 py-4 text-sm">{cost.date}</td>
                <td className="px-6 py-4 font-bold">{cost.destination_name}</td>
                <td className="px-6 py-4 text-stone-500">{cost.material_type}</td>
                <td className="px-6 py-4 font-mono">{cost.quantity?.toLocaleString() || 0}</td>
                <td className="px-6 py-4 font-mono font-bold">₪{cost.cost_per_unit.toLocaleString()}</td>
                <td className="px-6 py-4 font-mono text-stone-500">₪{(cost.cost_per_unit * (cost.quantity || 0)).toLocaleString()}</td>
                <td className="px-6 py-4 text-left">
                  <button onClick={() => handleDelete(cost.id)} className="text-stone-300 hover:text-red-500 transition-colors">
                    <Trash2 size={16} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
function SuppliersScreen({ suppliers, refresh }: { suppliers: Supplier[], refresh: () => void }) {
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({ name: '', tax_id: '', phone: '', notes: '' });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/suppliers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      
      if (!res.ok) throw new Error('שגיאה בשמירת הספק');

      setFormData({ name: '', tax_id: '', phone: '', notes: '' });
      setShowForm(false);
      refresh();
      alert('הספק נוסף בהצלחה');
    } catch (error: any) {
      alert('שגיאה: ' + error.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <Users className="text-emerald-600" />
          ספקים וקבלנים
        </h2>
        <button onClick={() => setShowForm(!showForm)} className="bg-emerald-600 text-white px-4 py-2 rounded-xl flex items-center gap-2">
          <Plus size={20}/> ספק חדש
        </button>
      </div>

      {showForm && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-6">
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input placeholder="שם ספק" className="w-full" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required />
            <input placeholder="ח.פ / ת.ז" className="w-full" value={formData.tax_id} onChange={e => setFormData({...formData, tax_id: e.target.value})} />
            <input placeholder="טלפון" className="w-full" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} />
            <input placeholder="הערות" className="w-full" value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} />
            <button type="submit" className="md:col-span-2 bg-emerald-600 text-white py-2 rounded-xl">שמור ספק</button>
          </form>
        </motion.div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {suppliers.map(s => (
          <div key={s.id} className="glass-card p-6 space-y-3">
            <div className="flex justify-between items-start">
              <h3 className="font-bold text-lg">{s.name}</h3>
              <span className="text-xs bg-stone-100 px-2 py-1 rounded text-stone-500">{s.tax_id || 'ללא ח.פ'}</span>
            </div>
            <p className="text-sm text-stone-500">{s.phone || 'אין טלפון'}</p>
            <div className="pt-3 border-t border-stone-100 flex gap-2">
              <button className="text-xs text-emerald-600 font-bold">צפה בכרטיס</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// --- Finance Screen ---
function FinanceScreen({ suppliers, payments, refresh }: { suppliers: Supplier[], payments: Payment[], refresh: () => void }) {
  const [showPayForm, setShowPayForm] = useState(false);
  const [balances, setBalances] = useState<{id:number, name:string, total_purchases:number, total_paid:number}[]>([]);
  const [payData, setPayData] = useState({
    supplier_id: '',
    amount: '',
    date: new Date().toISOString().split('T')[0],
    method: 'העברה',
    reference: ''
  });

  const fetchBalances = async () => {
    const res = await fetch('/api/finance/summary');
    setBalances(await res.json());
  };

  useEffect(() => { fetchBalances(); }, []);

  const handlePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch('/api/payments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...payData,
        amount: Number(payData.amount),
        supplier_id: Number(payData.supplier_id)
      })
    });
    setShowPayForm(false);
    refresh();
    fetchBalances();
  };

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <Wallet className="text-emerald-600" />
          כספים ותשלומים
        </h2>
        <button onClick={() => setShowPayForm(!showPayForm)} className="bg-emerald-600 text-white px-4 py-2 rounded-xl flex items-center gap-2">
          <CreditCard size={20}/> רישום תשלום
        </button>
      </div>

      {showPayForm && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-6">
          <form onSubmit={handlePayment} className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <select className="w-full" value={payData.supplier_id} onChange={e => setPayData({...payData, supplier_id: e.target.value})} required>
              <option value="">בחר ספק...</option>
              {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <input type="number" placeholder="סכום תשלום" className="w-full" value={payData.amount} onChange={e => setPayData({...payData, amount: e.target.value})} required />
            <input type="date" className="w-full" value={payData.date} onChange={e => setPayData({...payData, date: e.target.value})} required />
            <select className="w-full" value={payData.method} onChange={e => setPayData({...payData, method: e.target.value})}>
              <option value="העברה">העברה</option>
              <option value="מזומן">מזומן</option>
              <option value="צ'ק">צ'ק</option>
            </select>
            <input placeholder="אסמכתא" className="w-full" value={payData.reference} onChange={e => setPayData({...payData, reference: e.target.value})} />
            <button type="submit" className="bg-emerald-600 text-white py-2 rounded-xl">בצע תשלום</button>
          </form>
        </motion.div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 glass-card overflow-x-auto">
          <div className="p-6 border-b border-stone-100 min-w-[600px]">
            <h3 className="font-bold">יתרות ספקים</h3>
          </div>
          <table className="w-full text-right min-w-[600px]">
            <thead className="bg-stone-50 text-xs">
              <tr>
                <th className="px-6 py-3">ספק</th>
                <th className="px-6 py-3">סה"כ רכישות</th>
                <th className="px-6 py-3">סה"כ שולם</th>
                <th className="px-6 py-3">יתרה לתשלום</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {balances.map(b => (
                <tr key={b.id}>
                  <td className="px-6 py-4 font-bold">{b.name}</td>
                  <td className="px-6 py-4">₪{b.total_purchases.toLocaleString()}</td>
                  <td className="px-6 py-4 text-emerald-600">₪{b.total_paid.toLocaleString()}</td>
                  <td className={`px-6 py-4 font-bold ${b.total_purchases - b.total_paid > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                    ₪{(b.total_purchases - b.total_paid).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="glass-card p-6">
          <h3 className="font-bold mb-4">תשלומים אחרונים</h3>
          <div className="space-y-4">
            {payments.slice(0, 10).map(p => (
              <div key={p.id} className="flex justify-between items-center p-3 bg-stone-50 rounded-lg">
                <div>
                  <p className="text-sm font-bold">{p.supplier_name}</p>
                  <p className="text-xs text-stone-400">{p.date} | {p.method}</p>
                </div>
                <p className="font-bold text-emerald-600">₪{p.amount.toLocaleString()}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// --- Reports Screen ---
function ReportsScreen({ transactions, suppliers, containerCosts }: { transactions: Transaction[], suppliers: Supplier[], containerCosts: ContainerCost[] }) {
  const [selectedReport, setSelectedReport] = useState<string | null>(null);
  const [filterDate, setFilterDate] = useState(new Date().toISOString().slice(0, 7)); // YYYY-MM

  const filteredTransactions = transactions.filter(tx => {
    const txMonth = tx.date.slice(0, 7);
    if (txMonth !== filterDate) return false;

    if (selectedReport === 'נקודה ירוקה בע״מ') {
      return tx.destination_name?.includes('נקודה ירוקה');
    }
    if (selectedReport === 'סייקל כלכלה מעגלית בע״מ') {
      return tx.destination_name?.includes('סייקל');
    }
    if (selectedReport === 'רכישות') {
      return tx.type === 'inbound';
    }
    return true;
  });

  const filteredCosts = containerCosts.filter(c => {
    const cMonth = c.date.slice(0, 7);
    const matchesDest = selectedReport === 'רכישות' || 
      (selectedReport === 'נקודה ירוקה בע״מ' && c.destination_name?.includes('נקודה ירוקה')) ||
      (selectedReport === 'סייקל כלכלה מעגלית בע״מ' && c.destination_name?.includes('סייקל'));
    return cMonth === filterDate && matchesDest;
  });

  // Helper to get calculated quantity if missing
  const getTxQty = (tx: Transaction) => {
    if (tx.quantity > 0) return tx.quantity;
    if (tx.destination_name?.includes('נקודה ירוקה') && CONVERSION_FACTORS[tx.material_type]) {
      return Math.round((tx.weight / 1000) * CONVERSION_FACTORS[tx.material_type]);
    }
    return 0;
  };

  // Helper to get revenue (recalculate if total_amount is missing)
  const getTxRevenue = (tx: Transaction) => {
    const w = tx.weight || 0;
    const q = getTxQty(tx);
    
    // Use saved amount if available and > 0
    if (tx.total_amount && tx.total_amount > 0) return tx.total_amount;
    
    // Fallback: try to find the latest sales price for this destination
    let upc = tx.unit_price_container || 0;
    if (upc === 0) {
      // Default prices based on user instructions
      if (tx.destination_name?.includes('נקודה ירוקה')) {
        upc = 0.31; // Green Point pays 0.31 per container
      } else if (tx.destination_name?.includes('סייקל')) {
        upc = 0.33; // Cycle pays 0.33 per container
      } else {
        const latestPriceTx = transactions
          .filter(t => t.type === 'outbound' && t.destination_name === tx.destination_name && (t.unit_price_container || 0) > 0 && t.date <= tx.date)
          .sort((a, b) => b.date.localeCompare(a.date))[0];
        upc = latestPriceTx ? latestPriceTx.unit_price_container || 0 : 0;
      }
    }

    const upk = tx.unit_price_kg || 0;
    return (w * upk) + (q * upc);
  };

  // Helper to get cost per unit for a specific date/destination/material
  const getCostPerUnit = (dest: string, material: string, date: string) => {
    const relevant = containerCosts
      .filter(c => (dest.includes('נקודה ירוקה') && c.destination_name.includes('נקודה ירוקה')) || 
                   (dest.includes('סייקל') && c.destination_name.includes('סייקל')))
      .filter(c => !c.material_type || c.material_type === material)
      .filter(c => c.date <= date)
      .sort((a, b) => b.date.localeCompare(a.date));
    return relevant.length > 0 ? relevant[0].cost_per_unit : 0;
  };

  // Calculate stats
  const outboundTx = filteredTransactions.filter(tx => tx.type === 'outbound');
  const inboundTx = filteredTransactions.filter(tx => tx.type === 'inbound');

  const totalWeightSent = outboundTx.reduce((sum, tx) => sum + tx.weight, 0);
  const totalQtySent = outboundTx.reduce((sum, tx) => sum + getTxQty(tx), 0);
  const totalRevenue = outboundTx.reduce((sum, tx) => sum + getTxRevenue(tx), 0);

  const totalWeightReceived = inboundTx.reduce((sum, tx) => sum + tx.weight, 0);
  const totalQtyReceived = inboundTx.reduce((sum, tx) => sum + tx.quantity, 0);

  // Total containers purchased (from Cost Management)
  const totalPurchaseQty = filteredCosts.reduce((sum, c) => sum + c.quantity, 0);
  const totalPurchaseCost = filteredCosts.reduce((sum, c) => sum + (c.cost_per_unit * c.quantity), 0);

  // Profit calculation: Revenue from sales - (Quantity Sent * Cost per Unit at time of shipment)
  const totalOperatingCost = outboundTx.reduce((sum, tx) => sum + (getTxQty(tx) * getCostPerUnit(tx.destination_name || '', tx.material_type, tx.date)), 0);
  const profit = totalRevenue - totalOperatingCost;

  if (selectedReport) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <button onClick={() => setSelectedReport(null)} className="flex items-center gap-2 text-stone-500 hover:text-stone-900">
            <ChevronRight className="rotate-180" size={20}/> חזרה לדוחות
          </button>
          <div className="flex items-center gap-4">
            <div className="flex flex-col items-end">
              <span className="text-[10px] text-stone-400 font-bold">חודש דוח</span>
              <input 
                type="month" 
                className="text-sm border-none bg-transparent p-0 focus:ring-0" 
                value={filterDate} 
                onChange={e => setFilterDate(e.target.value)} 
              />
            </div>
            <button onClick={() => window.print()} className="bg-stone-900 text-white px-4 py-2 rounded-xl text-sm font-bold">הדפס דוח</button>
          </div>
        </div>

        {filteredTransactions.length === 0 && filteredCosts.length === 0 ? (
          <div className="glass-card p-12 text-center space-y-4">
            <div className="w-16 h-16 bg-stone-100 rounded-full flex items-center justify-center mx-auto text-stone-400">
              <AlertCircle size={32} />
            </div>
            <div>
              <h3 className="text-xl font-bold">לא נמצאו נתונים לתקופה זו ({filterDate})</h3>
              <p className="text-stone-500">נסה לבחור חודש אחר או וודא שהזנת הובלות או עלויות בתאריכים אלו.</p>
            </div>
          </div>
        ) : (
          <div className="glass-card p-8 space-y-8">
            <div className="text-center border-b border-stone-100 pb-8">
              <h2 className="text-3xl font-bold">דוח משלוחים ורווחיות - {selectedReport}</h2>
              <p className="text-stone-500 mt-2">תקופה: {filterDate}</p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
              <div className="text-center p-3 md:p-4 bg-stone-50 rounded-2xl border border-stone-100">
                <p className="text-[9px] md:text-[10px] text-stone-500 font-bold uppercase mb-1">סה"כ מיכלים שנשלחו</p>
                <p className="text-sm md:text-xl font-bold text-orange-600">{totalQtySent.toLocaleString()} יח'</p>
                <p className="text-[9px] md:text-[10px] text-stone-400 mt-1">משקל: {totalWeightSent.toLocaleString()} ק"ג</p>
              </div>
              <div className="text-center p-3 md:p-4 bg-stone-50 rounded-2xl border border-stone-100">
                <p className="text-[9px] md:text-[10px] text-stone-500 font-bold uppercase mb-1">עלות רכש מיכלים</p>
                <p className="text-sm md:text-xl font-bold text-blue-600">₪{totalOperatingCost.toLocaleString()}</p>
                <p className="text-[9px] md:text-[10px] text-stone-400 mt-1">לפי מחיר קנייה</p>
              </div>
              <div className="text-center p-3 md:p-4 bg-emerald-50 rounded-2xl border border-emerald-100">
                <p className="text-[9px] md:text-[10px] text-emerald-600 font-bold uppercase mb-1">הכנסה ממכירה (0.31₪)</p>
                <p className="text-sm md:text-xl font-bold text-emerald-900">₪{totalRevenue.toLocaleString()}</p>
                <p className="text-[9px] md:text-[10px] text-emerald-600/60 mt-1">לפי מפתחות המרה</p>
              </div>
              <div className="text-center p-3 md:p-4 bg-stone-900 rounded-2xl text-white shadow-xl shadow-stone-200">
                <p className="text-[9px] md:text-[10px] text-stone-400 font-bold uppercase mb-1">רווח נקי מהובלות</p>
                <p className={`text-sm md:text-2xl font-bold ${profit >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                  {profit < 0 ? '-' : '+'}₪{Math.abs(profit).toLocaleString()}
                </p>
                <p className="text-[9px] md:text-[10px] text-stone-500 mt-1">הכנסה פחות עלות</p>
              </div>
            </div>

            {outboundTx.length > 0 && (
              <div className="space-y-4">
                <h3 className="font-bold text-lg border-b pb-2 flex justify-between items-center">
                  <span>פירוט הובלות יוצאות</span>
                  <span className="text-xs font-normal text-stone-400">סה"כ הובלות: {outboundTx.length}</span>
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-right border-collapse min-w-[800px]">
                  <thead>
                    <tr className="border-b-2 border-stone-200 text-stone-400 text-xs uppercase">
                      <th className="py-4 px-2">תאריך</th>
                      <th className="py-4 px-2">יעד</th>
                      <th className="py-4 px-2">חומר</th>
                      <th className="py-4 px-2 text-left">משקל</th>
                      <th className="py-4 px-2 text-left">כמות</th>
                      <th className="py-4 px-2 text-left">הכנסה</th>
                      <th className="py-4 px-2 text-left">עלות מיכל</th>
                      <th className="py-4 px-2 text-left">רווח</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {outboundTx.map(tx => {
                      const qty = getTxQty(tx);
                      const costPerUnit = getCostPerUnit(tx.destination_name || '', tx.material_type, tx.date);
                      const cost = qty * costPerUnit;
                      const revenue = getTxRevenue(tx);
                      const txProfit = revenue - cost;
                      return (
                        <tr key={tx.id} className="hover:bg-stone-50 transition-colors">
                          <td className="py-4 px-2 text-sm font-mono">{tx.date}</td>
                          <td className="py-4 px-2 font-bold text-orange-600">{tx.destination_name}</td>
                          <td className="py-4 px-2 text-sm">{tx.material_type}</td>
                          <td className="py-4 px-2 text-left font-mono">{tx.weight.toLocaleString()}</td>
                          <td className="py-4 px-2 text-left font-mono">{qty.toLocaleString()}</td>
                          <td className="py-4 px-2 text-left font-mono font-bold text-emerald-600">₪{revenue.toLocaleString()}</td>
                          <td className="py-4 px-2 text-left font-mono text-stone-400">₪{cost.toLocaleString()}</td>
                          <td className={`py-4 px-2 text-left font-mono font-bold ${txProfit >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                            ₪{txProfit.toLocaleString()}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

            {filteredCosts.length > 0 && (
              <div className="space-y-4">
                <h3 className="font-bold text-lg border-b pb-2">פירוט רכש מיכלים</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-right border-collapse min-w-[600px]">
                  <thead>
                    <tr className="border-b-2 border-stone-200 text-stone-400 text-xs uppercase">
                      <th className="py-4 px-2">תאריך</th>
                      <th className="py-4 px-2">יעד</th>
                      <th className="py-4 px-2 text-left">כמות</th>
                      <th className="py-4 px-2 text-left">עלות ליחידה</th>
                      <th className="py-4 px-2 text-left">סה"כ עלות</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {filteredCosts.map(c => (
                      <tr key={c.id}>
                        <td className="py-4 px-2 text-sm font-mono">{c.date}</td>
                        <td className="py-4 px-2 font-bold text-blue-600">{c.destination_name}</td>
                        <td className="py-4 px-2 text-left font-mono">{c.quantity.toLocaleString()}</td>
                        <td className="py-4 px-2 text-left font-mono">₪{c.cost_per_unit.toLocaleString()}</td>
                        <td className="py-4 px-2 text-left font-mono font-bold text-red-500">₪{(c.quantity * c.cost_per_unit).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header>
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <FileText className="text-emerald-600" />
          דוחות וסיכומים
        </h2>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <ReportLink 
          onClick={() => setSelectedReport('נקודה ירוקה בע״מ')}
          title="דוח משלוחים לנקודה ירוקה" 
          description="סיכום חודשי של כל ההובלות היוצאות ליעד זה" 
        />
        <ReportLink 
          onClick={() => setSelectedReport('סייקל כלכלה מעגלית בע״מ')}
          title="דוח משלוחים לסייקל" 
          description="סיכום חודשי של כל ההובלות היוצאות ליעד זה" 
        />
        <ReportLink 
          onClick={() => setSelectedReport('רכישות')}
          title="דוח רכישות מספקים" 
          description="פירוט משקלים ועלויות לפי ספק ותקופה" 
        />
        <ReportLink 
          title="דוח יתרות וחובות" 
          description="תמונת מצב כספית מול כל הקבלנים" 
        />
        <ReportLink 
          title="דוח מסמכים חסרים" 
          description="איתור הובלות ללא תעודות שקילה או משלוח" 
        />
      </div>
    </div>
  );
}

function ReportLink({ title, description, onClick }: { title: string, description: string, onClick?: () => void }) {
  return (
    <button onClick={onClick} className="glass-card p-6 text-right hover:border-emerald-500 transition-all group">
      <h3 className="font-bold text-lg group-hover:text-emerald-600">{title}</h3>
      <p className="text-sm text-stone-500 mt-2">{description}</p>
      <div className="mt-4 flex items-center gap-2 text-emerald-600 text-xs font-bold">
        הפק דוח <ChevronRight size={14}/>
      </div>
    </button>
  );
}
