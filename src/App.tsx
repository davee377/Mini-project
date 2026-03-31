/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ErrorBoundary from './components/ErrorBoundary';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import StudentDashboard from './pages/StudentDashboard';
import EventListingPage from './pages/EventListingPage';
import EventDetailsPage from './pages/EventDetailsPage';
import QRScannerPage from './pages/QRScannerPage';
import EventCreationPage from './pages/EventCreationPage';
import EventManagementPage from './pages/EventManagementPage';
import TeacherDashboard from './pages/TeacherDashboard';
import AdminDashboard from './pages/AdminDashboard';
import DataExplorerPage from './pages/DataExplorerPage';
import CertificatePage from './pages/CertificatePage';
import CertificatesListingPage from './pages/CertificatesListingPage';
import DutyLeavePage from './pages/DutyLeavePage';
import SeedData from './components/SeedData';

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <Router>
          <Routes>
          <Route path="/login" element={<LoginPage />} />
          
          <Route element={<Layout />}>
            <Route path="/dashboard" element={<StudentDashboard />} />
            <Route path="/events" element={<EventListingPage />} />
            <Route path="/events/:id" element={<EventDetailsPage />} />
            <Route path="/certificates" element={<CertificatesListingPage />} />
            <Route path="/certificates/:id" element={<CertificatePage />} />
            <Route path="/duty-leave" element={<DutyLeavePage />} />
            
            {/* Organizer Routes */}
            <Route path="/organizer/dashboard" element={<StudentDashboard />} />
            <Route path="/organizer/create-event" element={<EventCreationPage />} />
            <Route path="/organizer/manage-events" element={<EventManagementPage />} />
            <Route path="/organizer/scanner" element={<QRScannerPage />} />
            
            {/* Teacher Routes */}
            <Route path="/teacher/dashboard" element={<TeacherDashboard />} />
            <Route path="/teacher/approvals" element={<TeacherDashboard />} />
            <Route path="/teacher/duty-leave" element={<TeacherDashboard />} />
            
            {/* Admin Routes */}
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            <Route path="/admin/analytics" element={<AdminDashboard />} />
            <Route path="/admin/explorer" element={<DataExplorerPage />} />
            
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
          </Route>
        </Routes>
      </Router>
    </AuthProvider>
    </ErrorBoundary>
  );
}

