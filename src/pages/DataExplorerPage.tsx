import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { 
  Database, 
  Users, 
  Calendar, 
  Shield, 
  Award, 
  FileText, 
  Search,
  ChevronDown,
  ChevronUp,
  CheckCircle
} from 'lucide-react';

type TableName = 'student' | 'teacher' | 'admin' | 'club' | 'event' | 'event_registration' | 'attendance' | 'certificate' | 'duty_leave' | 'participation_log';

export default function DataExplorerPage() {
  const [activeTable, setActiveTable] = useState<TableName>('student');
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [counts, setCounts] = useState<Record<string, number>>({});

  const tables: { id: TableName; label: string; icon: any }[] = [
    { id: 'student', label: 'Students', icon: Users },
    { id: 'teacher', label: 'Teachers', icon: Shield },
    { id: 'admin', label: 'Admins', icon: Shield },
    { id: 'club', label: 'Clubs', icon: Database },
    { id: 'event', label: 'Events', icon: Calendar },
    { id: 'event_registration', label: 'Registrations', icon: FileText },
    { id: 'attendance', label: 'Attendance', icon: CheckCircle },
    { id: 'certificate', label: 'Certificates', icon: Award },
    { id: 'duty_leave', label: 'Duty Leaves', icon: FileText },
    { id: 'participation_log', label: 'Logs', icon: Database },
  ];

  useEffect(() => {
    const fetchCounts = async () => {
      const newCounts: Record<string, number> = {};
      for (const table of tables) {
        const { count } = await supabase.from(table.id).select('*', { count: 'exact', head: true });
        newCounts[table.id] = count || 0;
      }
      setCounts(newCounts);
    };
    fetchCounts();
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      const { data: tableData, error } = await supabase
        .from(activeTable)
        .select('*')
        .limit(50);
      
      if (tableData) setData(tableData);
      setLoading(false);
    };
    fetchData();
  }, [activeTable]);

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold text-gray-900">Data Explorer</h1>
        <p className="text-gray-500 mt-1">Direct view of all database tables and records.</p>
      </header>

      <div className="flex flex-wrap gap-2">
        {tables.map((table) => (
          <button
            key={table.id}
            onClick={() => setActiveTable(table.id)}
            className={`flex items-center px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeTable === table.id
                ? 'bg-indigo-600 text-white shadow-md'
                : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
            }`}
          >
            <table.icon className="w-4 h-4 mr-2" />
            {table.label}
            <span className={`ml-2 px-1.5 py-0.5 rounded-full text-[10px] ${
              activeTable === table.id ? 'bg-indigo-500 text-white' : 'bg-gray-100 text-gray-500'
            }`}>
              {counts[table.id] || 0}
            </span>
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
          <h2 className="text-lg font-bold text-gray-900 capitalize">{activeTable.replace('_', ' ')} Records</h2>
          <div className="text-xs text-gray-500">Showing up to 50 most recent records</div>
        </div>

        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-12 flex justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
            </div>
          ) : data.length > 0 ? (
            <table className="w-full text-left border-collapse">
              <thead className="bg-gray-50 text-xs font-bold text-gray-500 uppercase tracking-wider border-b border-gray-200">
                <tr>
                  {Object.keys(data[0]).map((key) => (
                    <th key={key} className="px-6 py-4 whitespace-nowrap">{key.replace('_', ' ')}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.map((row, i) => (
                  <tr key={i} className="hover:bg-gray-50 transition-colors">
                    {Object.values(row).map((val: any, j) => (
                      <td key={j} className="px-6 py-4 text-sm text-gray-600 whitespace-nowrap max-w-xs truncate">
                        {val === null ? <span className="text-gray-300 italic">null</span> : 
                         typeof val === 'boolean' ? (val ? 'true' : 'false') :
                         typeof val === 'object' ? JSON.stringify(val) : 
                         val.toString()}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="p-12 text-center text-gray-500">
              No data found in this table.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
