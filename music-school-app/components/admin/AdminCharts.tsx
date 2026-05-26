"use client";

import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell
} from 'recharts'
import { MoreHorizontal, Filter, Download } from 'lucide-react'

const revenueData = [
  { name: 'Jan', revenue: 4500, students: 24 },
  { name: 'Feb', revenue: 5200, students: 28 },
  { name: 'Mar', revenue: 4800, students: 26 },
  { name: 'Apr', revenue: 6100, students: 32 },
  { name: 'May', revenue: 5900, students: 30 },
  { name: 'Jun', revenue: 7200, students: 38 },
]

const instrumentData = [
  { name: 'Piano', count: 45 },
  { name: 'Guitar', count: 32 },
  { name: 'Vocals', count: 28 },
  { name: 'Drums', count: 18 },
  { name: 'Sax', count: 12 },
]

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6']

export default function AdminCharts() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Revenue Area Chart */}
      <div className="lg:col-span-2 bg-white p-8 rounded-[2.5rem] border border-emerald-900/5 shadow-sm">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h3 className="text-lg font-black text-[#063124] tracking-tight">Revenue Overview</h3>
            <p className="text-[11px] font-bold text-emerald-900/40 uppercase tracking-widest mt-1">Monthly performance</p>
          </div>
          <div className="flex gap-2">
            <button className="p-2.5 rounded-xl bg-emerald-900/5 text-emerald-900/40 hover:text-emerald-900 transition-colors">
              <Filter className="w-4 h-4" />
            </button>
            <button className="p-2.5 rounded-xl bg-emerald-900/5 text-emerald-900/40 hover:text-emerald-900 transition-colors">
              <Download className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={revenueData}>
              <defs>
                <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.1}/>
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis 
                dataKey="name" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: '#64748b', fontSize: 11, fontWeight: 700 }} 
                dy={10}
              />
              <YAxis 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: '#64748b', fontSize: 11, fontWeight: 700 }} 
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#fff', 
                  borderRadius: '16px', 
                  border: 'none', 
                  boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' 
                }}
              />
              <Area 
                type="monotone" 
                dataKey="revenue" 
                stroke="#10b981" 
                strokeWidth={4}
                fillOpacity={1} 
                fill="url(#colorRevenue)" 
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Instruments Bar Chart */}
      <div className="bg-white p-8 rounded-[2.5rem] border border-emerald-900/5 shadow-sm">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h3 className="text-lg font-black text-[#063124] tracking-tight">Popularity</h3>
            <p className="text-[11px] font-bold text-emerald-900/40 uppercase tracking-widest mt-1">By Instrument</p>
          </div>
          <button className="p-2.5 rounded-xl bg-emerald-900/5 text-emerald-900/40 hover:text-emerald-900 transition-colors">
            <MoreHorizontal className="w-4 h-4" />
          </button>
        </div>

        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={instrumentData}>
              <XAxis 
                dataKey="name" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: '#64748b', fontSize: 10, fontWeight: 700 }}
                dy={10}
              />
              <Tooltip cursor={{ fill: '#f8fafc' }} />
              <Bar dataKey="count" radius={[8, 8, 8, 8]} barSize={24}>
                {instrumentData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}
