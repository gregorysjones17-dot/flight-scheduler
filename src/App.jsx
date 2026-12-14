import React, { useState, useMemo, useEffect } from 'react';
import { db } from './firebase.js';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';

// ============================================================================
// INLINE SVG ICONS (Zero external library dependencies for reliable rendering)
// ============================================================================
const Icon = ({ path, className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    {path}
  </svg>
);

const Icons = {
  Calendar: (p) => (
    <Icon
      {...p}
      path={
        <>
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </>
      }
    />
  ),
  Shield: (p) => (
    <Icon
      {...p}
      path={<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />}
    />
  ),
  Cloud: (p) => (
    <Icon
      {...p}
      path={<path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z" />}
    />
  ),
  Users: (p) => (
    <Icon
      {...p}
      path={
        <>
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </>
      }
    />
  ),
  CheckCircle: (p) => (
    <Icon
      {...p}
      path={
        <>
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
          <polyline points="22 4 12 14.01 9 11.01" />
        </>
      }
    />
  ),
  AlertTriangle: (p) => (
    <Icon
      {...p}
      path={
        <>
          <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
          <line x1="12" y1="9" x2="12" y2="13" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </>
      }
    />
  ),
  ChevronLeft: (p) => <Icon {...p} path={<polyline points="15 18 9 12 15 6" />} />,
  ChevronRight: (p) => <Icon {...p} path={<polyline points="9 18 15 12 9 6" />} />,
  BookOpen: (p) => (
    <Icon
      {...p}
      path={
        <>
          <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
          <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
        </>
      }
    />
  ),
  X: (p) => (
    <Icon
      {...p}
      path={
        <>
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </>
      }
    />
  ),
};

// ============================================================================
// CONSTANTS & OPSEC-SANITIZED INITIAL DATA
// ============================================================================
const TODAY_DATE = '2026-12-08';

// OPSEC-Safe AIRF Reading Card File Catalog (ZERO hyperlinks or external URLs)
const INITIAL_AIRF_FILES = [
  { id: 'a12', code: 'AIRF 27-12', title: 'Winter Icing & Cold Weather Operations SOP', summary: 'Updated cold weather preflight and anti-ice procedures.', dateIssued: '2026-12-02' },
  { id: 'a11', code: 'AIRF 27-11', title: 'Night Vision Device Currency & Weather Minima', summary: 'Clarification on Unaided vs. NVD period progression windows.', dateIssued: '2026-11-18' },
  { id: 'a10', code: 'AIRF 27-10', title: 'Local Airspace & Noise Abatement Corridors', summary: 'Updated altitude floors and reporting checkpoints.', dateIssued: '2026-11-05' },
  { id: 'a09', code: 'AIRF 27-09', title: 'Crew Endurance & Fighter Management Guidance', summary: 'Rest cycle and duty day tracking standards.', dateIssued: '2026-10-24' },
  { id: 'a08', code: 'AIRF 27-08', title: 'Updated ATP MFR & Annual Task Matrix', summary: 'FY27 Aircrew Training Program baseline requirements.', dateIssued: '2026-10-18' },
  { id: 'a07', code: 'AIRF 27-07', title: '1st Quarter Standardization Review', summary: 'Q1 FY27 safety trends and checklist updates.', dateIssued: '2026-10-14' },
  { id: 'a06', code: 'AIRF 27-06', title: 'Updates to Flight Records & Closeout SOP', summary: 'Standardized post-flight logging and verification steps.', dateIssued: '2026-10-10' },
  { id: 'a05', code: 'AIRF 27-05', title: 'FY27 State Standardization Committee Agenda', summary: 'Annual readiness focus items.', dateIssued: '2026-10-08' },
  { id: 'a04', code: 'AIRF 27-04', title: 'Facility Duty Stations & Emergency Egress', summary: 'Updated flight line accountability procedures.', dateIssued: '2026-10-05' },
  { id: 'a03', code: 'AIRF 27-03', title: 'Flight Line Identification & Ramp Safety', summary: 'Ramp marshaling and PPE requirements.', dateIssued: '2026-10-03' },
  { id: 'a02', code: 'AIRF 27-02', title: 'Updated AASF IMAA / MOC Authorization Memo', summary: 'Ground run and maintenance operational check procedures.', dateIssued: '2026-10-02' },
  { id: 'a01', code: 'AIRF 27-01', title: 'FY27 Annual Reading File Baseline Reset', summary: 'Initial Q1 FY27 reading file index.', dateIssued: '2026-10-01' },
];

// Sanitized Roster (Last Name, First Initial ONLY — zero ranks, quals, or emails)
const INITIAL_ROSTER = [
  // Scheduler Admins
  { id: 'u1', name: 'Jones, G', roleTier: 'Scheduler Admin', niReadDate: '2026-12-03', qtrReadDate: '2026-10-06', exp7120: '2027-08-31', semiCertDue: '2027-03-31', exp2992: '2027-08-31', expAlse: '2027-05-15' },
  { id: 'u2', name: 'Vasquez, C', roleTier: 'Scheduler Admin', niReadDate: '2026-12-02', qtrReadDate: '2026-10-09', exp7120: '2027-06-30', semiCertDue: '2027-03-31', exp2992: '2027-06-30', expAlse: '2027-04-20' },
  { id: 'u3', name: 'Williams, D', roleTier: 'Scheduler Admin', niReadDate: '2026-12-04', qtrReadDate: '2026-10-11', exp7120: '2027-09-30', semiCertDue: '2027-03-31', exp2992: '2027-09-30', expAlse: '2027-07-01' },
  { id: 'u4', name: 'Martel, C', roleTier: 'Scheduler Admin', niReadDate: '2026-12-03', qtrReadDate: '2026-10-08', exp7120: '2027-05-31', semiCertDue: '2027-03-31', exp2992: '2027-05-31', expAlse: '2027-04-10' },
  { id: 'u5', name: 'Grylka, M', roleTier: 'Scheduler Admin', niReadDate: '2026-12-02', qtrReadDate: '2026-10-05', exp7120: '2027-07-31', semiCertDue: 'N/A', exp2992: '2027-07-31', expAlse: '2027-06-15' },

  // Approvers
  { id: 'u6', name: "D'Agostino, A", roleTier: 'Approver', niReadDate: '2026-12-03', qtrReadDate: '2026-10-10', exp7120: '2027-04-30', semiCertDue: '2027-03-31', exp2992: '2027-04-30', expAlse: '2027-03-15' },
  { id: 'u7', name: 'Belanger, J', roleTier: 'Approver', niReadDate: '2026-12-02', qtrReadDate: '2026-10-07', exp7120: '2027-07-31', semiCertDue: '2027-03-31', exp2992: '2027-07-31', expAlse: '2027-05-30' },
  { id: 'u8', name: 'Donovan, T', roleTier: 'Approver', niReadDate: '2026-12-05', qtrReadDate: '2026-10-12', exp7120: '2027-06-30', semiCertDue: '2027-03-31', exp2992: '2027-06-30', expAlse: '2027-05-01' },
  { id: 'u9', name: 'Biszko, M', roleTier: 'Approver', niReadDate: '2026-12-03', qtrReadDate: '2026-10-06', exp7120: '2027-07-31', semiCertDue: '2027-03-31', exp2992: '2027-07-31', expAlse: '2027-06-10' },
  { id: 'u10', name: 'Stocker, D', roleTier: 'Approver', niReadDate: '2026-12-02', qtrReadDate: '2026-10-04', exp7120: '2027-08-31', semiCertDue: '2027-03-31', exp2992: '2027-08-31', expAlse: '2027-06-01' },
  { id: 'u11', name: 'Ryan, M', roleTier: 'Approver', niReadDate: '2026-12-02', qtrReadDate: '2026-10-14', exp7120: '2027-06-30', semiCertDue: '2027-03-31', exp2992: '2027-06-30', expAlse: '2027-05-22' },
  { id: 'u12', name: 'Chasin, M', roleTier: 'Approver', niReadDate: '2026-12-02', qtrReadDate: '2026-10-09', exp7120: '2027-09-30', semiCertDue: '2027-03-31', exp2992: '2027-09-30', expAlse: '2027-07-18' },
  { id: 'u13', name: 'Warneke, R', roleTier: 'Approver', niReadDate: '2026-12-04', qtrReadDate: '2026-10-11', exp7120: '2027-06-30', semiCertDue: '2027-03-31', exp2992: '2027-06-30', expAlse: '2027-05-10' },
  { id: 'u14', name: 'Schnitzer, B', roleTier: 'Approver', niReadDate: '2026-12-04', qtrReadDate: '2026-10-13', exp7120: '2027-05-31', semiCertDue: '2027-03-31', exp2992: '2027-05-31', expAlse: '2027-04-12' },
  { id: 'u15', name: 'Newman, K', roleTier: 'Approver', niReadDate: '2026-12-04', qtrReadDate: '2026-10-08', exp7120: '2027-08-31', semiCertDue: 'N/A', exp2992: '2027-08-31', expAlse: '2027-06-30' },

  // Crew (Includes intentional NO-GO test cases)
  { id: 'u16', name: 'Picirilli, I', roleTier: 'Crew', niReadDate: '2026-11-19', qtrReadDate: '2026-10-10', exp7120: '2027-05-31', semiCertDue: '2027-03-31', exp2992: '2027-05-31', expAlse: '2027-04-15' },
  { id: 'u17', name: 'Fiero, J', roleTier: 'Crew', niReadDate: '2026-12-04', qtrReadDate: '2026-10-21', exp7120: '2027-07-31', semiCertDue: '2027-03-31', exp2992: '2027-07-31', expAlse: '2027-06-05' },
  { id: 'u18', name: 'Browning, C', roleTier: 'Crew', niReadDate: '2026-12-04', qtrReadDate: '2026-10-10', exp7120: '2027-07-31', semiCertDue: '2027-03-31', exp2992: '2027-07-31', expAlse: '2026-11-30' },
  { id: 'u19', name: 'Bessette, B', roleTier: 'Crew', niReadDate: '2026-12-03', qtrReadDate: '2026-10-12', exp7120: '2027-06-30', semiCertDue: '2027-03-31', exp2992: '2027-06-30', expAlse: '2027-05-12' },
  { id: 'u20', name: 'Mason, S', roleTier: 'Crew', niReadDate: '2026-12-03', qtrReadDate: '2026-10-14', exp7120: '2027-04-30', semiCertDue: '2027-03-31', exp2992: '2027-04-30', expAlse: '2027-03-25' },
  { id: 'u21', name: 'Mason, Z', roleTier: 'Crew', niReadDate: '2026-12-03', qtrReadDate: '2026-10-13', exp7120: '2027-05-31', semiCertDue: '2027-03-31', exp2992: '2027-05-31', expAlse: '2027-04-18' },
  { id: 'u22', name: 'Scanlon, K', roleTier: 'Crew', niReadDate: '2026-12-02', qtrReadDate: '2026-10-09', exp7120: '2027-08-31', semiCertDue: '2027-03-31', exp2992: '2027-08-31', expAlse: '2027-07-10' },
  { id: 'u23', name: 'Leveillee, T', roleTier: 'Crew', niReadDate: '2026-12-02', qtrReadDate: '2026-10-08', exp7120: '2027-06-30', semiCertDue: 'N/A', exp2992: '2027-06-30', expAlse: '2027-05-20' },
  { id: 'u24', name: 'Johnson, J', roleTier: 'Crew', niReadDate: '2026-12-02', qtrReadDate: '2026-10-06', exp7120: '2027-08-31', semiCertDue: '2027-03-31', exp2992: '2027-08-31', expAlse: '2027-06-15' },
  { id: 'u25', name: 'Read, B', roleTier: 'Crew', niReadDate: '2026-12-02', qtrReadDate: '2026-10-08', exp7120: '2027-06-30', semiCertDue: '2027-03-31', exp2992: '2027-06-30', expAlse: '2027-05-09' },
];

const SEAT_KEYS = ['Seat 1 (PC)', 'Seat 2 (PI)', 'Seat 3 (FI)', 'Seat 4 (CE)'];

const PERIOD_BUCKETS = [
  { num: '1', label: 'Period 1', windowTag: 'Day' },
  { num: '2', label: 'Period 2', windowTag: 'Day' },
  { num: '3', label: 'Period 3', windowTag: 'Night' },
  { num: '4', label: 'Period 4', windowTag: 'Night' },
];

const ALLOWED_MONTHS = [
  { year: 2026, month: 9, label: 'October 2026' },
  { year: 2026, month: 10, label: 'November 2026' },
  { year: 2026, month: 11, label: 'December 2026' },
  { year: 2027, month: 0, label: 'January 2027' },
  { year: 2027, month: 1, label: 'February 2027' },
  { year: 2027, month: 2, label: 'March 2027' },
];

const createEmptySeats = (presets = {}) => {
  const obj = {};
  SEAT_KEYS.forEach((k) => {
    obj[k] = presets[k] || null;
  });
  return obj;
};

const INITIAL_PERIODS = [
  {
    id: '2026-12-07-2A',
    date: '2026-12-07',
    lineLabel: 'Line A',
    lineCode: 'A',
    airframeCategory: 'Type 1',
    periodNum: '2',
    periodCode: '2A',
    periodLabel: 'Period 2',
    windowTag: 'Day',
    status: 'LOCKED',
    cancelReason: '',
    scheduledHours: 2.0,
    executedHours: 2.0,
    executionState: 'EXECUTED',
    assignedCrew: createEmptySeats({
      'Seat 1 (PC)': 'Belanger, J',
      'Seat 2 (PI)': 'Donovan, T',
      'Seat 4 (CE)': 'Leveillee, T',
    }),
  },
  {
    id: '2026-12-07-3A',
    date: '2026-12-07',
    lineLabel: 'Line A',
    lineCode: 'A',
    airframeCategory: 'Type 1',
    periodNum: '3',
    periodCode: '3A',
    periodLabel: 'Period 3',
    windowTag: 'Night',
    status: 'OPEN',
    cancelReason: '',
    scheduledHours: 2.0,
    executedHours: 0,
    executionState: 'SCHEDULED',
    assignedCrew: createEmptySeats({
      'Seat 1 (PC)': 'Belanger, J',
    }),
  },
  {
    id: '2026-12-07-3B',
    date: '2026-12-07',
    lineLabel: 'Line B',
    lineCode: 'B',
    airframeCategory: 'Type 1',
    periodNum: '3',
    periodCode: '3B',
    periodLabel: 'Period 3',
    windowTag: 'Night',
    status: 'OPEN',
    cancelReason: '',
    scheduledHours: 2.0,
    executedHours: 0,
    executionState: 'SCHEDULED',
    assignedCrew: createEmptySeats(),
  },
  {
    id: '2026-12-08-2A',
    date: '2026-12-08',
    lineLabel: 'Line A',
    lineCode: 'A',
    airframeCategory: 'Type 1',
    periodNum: '2',
    periodCode: '2A',
    periodLabel: 'Period 2',
    windowTag: 'Day',
    status: 'OPEN',
    cancelReason: '',
    scheduledHours: 2.0,
    executedHours: 0,
    executionState: 'SCHEDULED',
    assignedCrew: createEmptySeats(),
  },
  {
    id: '2026-12-08-3C',
    date: '2026-12-08',
    lineLabel: 'Line C',
    lineCode: 'C',
    airframeCategory: 'Type 2',
    periodNum: '3',
    periodCode: '3C',
    periodLabel: 'Period 3',
    windowTag: 'Night',
    status: 'OPEN',
    cancelReason: '',
    scheduledHours: 2.0,
    executedHours: 0,
    executionState: 'SCHEDULED',
    assignedCrew: createEmptySeats({
      'Seat 1 (PC)': 'Williams, D',
    }),
  },
  {
    id: '2026-12-09-2A',
    date: '2026-12-09',
    lineLabel: 'Line A',
    lineCode: 'A',
    airframeCategory: 'Type 1',
    periodNum: '2',
    periodCode: '2A',
    periodLabel: 'Period 2',
    windowTag: 'Day',
    status: 'CANCELLED',
    cancelReason: 'Weather',
    scheduledHours: 2.0,
    executedHours: 0,
    executionState: 'CANCELLED',
    assignedCrew: createEmptySeats(),
  },
  {
    id: '2026-12-09-3B',
    date: '2026-12-09',
    lineLabel: 'Line B',
    lineCode: 'B',
    airframeCategory: 'Type 1',
    periodNum: '3',
    periodCode: '3B',
    periodLabel: 'Period 3',
    windowTag: 'Night',
    status: 'OPEN',
    cancelReason: '',
    scheduledHours: 2.0,
    executedHours: 0,
    executionState: 'SCHEDULED',
    assignedCrew: createEmptySeats(),
  },
  {
    id: '2026-12-14-2A',
    date: '2026-12-14',
    lineLabel: 'Line A',
    lineCode: 'A',
    airframeCategory: 'Type 1',
    periodNum: '2',
    periodCode: '2A',
    periodLabel: 'Period 2',
    windowTag: 'Day',
    status: 'OPEN',
    cancelReason: '',
    scheduledHours: 2.0,
    executedHours: 0,
    executionState: 'SCHEDULED',
    assignedCrew: createEmptySeats(),
  },
  {
    id: '2026-12-15-3C',
    date: '2026-12-15',
    lineLabel: 'Line C',
    lineCode: 'C',
    airframeCategory: 'Type 2',
    periodNum: '3',
    periodCode: '3C',
    periodLabel: 'Period 3',
    windowTag: 'Night',
    status: 'OPEN',
    cancelReason: '',
    scheduledHours: 2.0,
    executedHours: 0,
    executionState: 'SCHEDULED',
    assignedCrew: createEmptySeats(),
  },
  {
    id: '2026-12-16-2B',
    date: '2026-12-16',
    lineLabel: 'Line B',
    lineCode: 'B',
    airframeCategory: 'Type 1',
    periodNum: '2',
    periodCode: '2B',
    periodLabel: 'Period 2',
    windowTag: 'Day',
    status: 'OPEN',
    cancelReason: '',
    scheduledHours: 2.0,
    executedHours: 0,
    executionState: 'SCHEDULED',
    assignedCrew: createEmptySeats(),
  },
];

const INITIAL_REQUESTS = [
  { id: 'r1', periodId: '2026-12-07-3A', crewName: 'Picirilli, I', seat: 'Seat 2 (PI)', notes: 'Available Night window', status: 'PENDING' },
  { id: 'r2', periodId: '2026-12-07-3A', crewName: 'Browning, C', seat: 'Seat 2 (PI)', notes: 'Available Period 3', status: 'PENDING' },
  { id: 'r3', periodId: '2026-12-07-3A', crewName: 'Leveillee, T', seat: 'Seat 4 (CE)', notes: 'Available Periods 2 & 3', status: 'PENDING' },
  { id: 'r4', periodId: '2026-12-07-3B', crewName: 'Schnitzer, B', seat: 'Seat 1 (PC)', notes: 'Available Period 3', status: 'PENDING' },
  { id: 'r5', periodId: '2026-12-07-3B', crewName: 'Bessette, B', seat: 'Seat 2 (PI)', notes: 'Available Monday evening', status: 'PENDING' },
  { id: 'r6', periodId: '2026-12-08-3C', crewName: 'Fiero, J', seat: 'Seat 2 (PI)', notes: 'Available Type 2 Night', status: 'PENDING' },
  { id: 'r7', periodId: '2026-12-08-3C', crewName: 'Scanlon, K', seat: 'Seat 2 (PI)', notes: 'Available Period 3', status: 'PENDING' },
];

const INITIAL_FLEX_BIDS = [
  { id: 'f1', date: '2026-12-10', crewName: 'Belanger, J', periods: ['2', '3'], seat: 'Seat 1 (PC)', notes: 'Available if weather shifts flying day' },
  { id: 'f2', date: '2026-12-10', crewName: 'Picirilli, I', periods: ['2', '3', '4'], seat: 'Seat 2 (PI)', notes: 'Available Thursday Day/Night' },
  { id: 'f3', date: '2026-12-10', crewName: 'Leveillee, T', periods: ['2', '3'], seat: 'Seat 4 (CE)', notes: 'Available Thursday if needed' },
  { id: 'f4', date: '2026-12-11', crewName: "D'Agostino, A", periods: ['1', '2'], seat: 'Seat 1 (PC)', notes: 'Available Friday Day periods' },
  { id: 'f5', date: '2026-12-11', crewName: 'Mason, S', periods: ['1', '2'], seat: 'Seat 2 (PI)', notes: 'Available Friday morning' },
];

// ============================================================================
// DATE & READINESS HELPERS
// ============================================================================
function daysBetween(startStr, endStr) {
  if (!startStr || !endStr) return null;
  const a = new Date(startStr + 'T12:00:00');
  const b = new Date(endStr + 'T12:00:00');
  return Math.floor((b - a) / (1000 * 60 * 60 * 24));
}

function evaluateCrewReadiness(member, latestAirfDate, quarterStartDate) {
  const reasons = [];

  const niValid = Boolean(member.niReadDate && latestAirfDate && member.niReadDate >= latestAirfDate);
  if (!niValid) reasons.push('Unread New AIRF');

  const qtrDelta = member.qtrReadDate ? daysBetween(quarterStartDate, member.qtrReadDate) : null;
  const qtrValid = qtrDelta !== null && qtrDelta >= 0 && qtrDelta <= 14;
  if (!qtrValid) {
    reasons.push(qtrDelta !== null && qtrDelta > 14 ? 'QTR >14 Days Overdue' : 'QTR Unread');
  }

  const valid7120 = Boolean(member.exp7120 && member.exp7120 >= TODAY_DATE);
  if (!valid7120) reasons.push('7120 Expired');

  const validSemi =
    member.semiCertDue === 'N/A' ||
    Boolean(member.semiCertDue && member.semiCertDue >= TODAY_DATE);
  if (!validSemi) reasons.push('Semi Cert Overdue');

  const valid2992 = Boolean(member.exp2992 && member.exp2992 >= TODAY_DATE);
  if (!valid2992) reasons.push('2992 Expired');

  const validAlse = Boolean(member.expAlse && member.expAlse >= TODAY_DATE);
  if (!validAlse) reasons.push('ALSE Expired');

  const isGo = niValid && qtrValid && valid7120 && validSemi && valid2992 && validAlse;
  return {
    isGo,
    statusLabel: isGo ? 'GO' : 'NO-GO',
    reasons,
    niValid,
    qtrValid,
    valid7120,
    validSemi,
    valid2992,
    validAlse,
  };
}

function getMonthGrid(year, monthIndex) {
  const firstDay = new Date(year, monthIndex, 1);
  const lastDay = new Date(year, monthIndex + 1, 0);
  const numDays = lastDay.getDate();
  const startOffset = firstDay.getDay();
  const days = [];

  for (let d = 1; d <= numDays; d++) {
    const dateStr = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const dt = new Date(year, monthIndex, d);
    days.push({
      day: d,
      dateStr,
      weekday: dt.toLocaleDateString('en-US', { weekday: 'short' }),
      dayOfWeek: dt.getDay(),
    });
  }

  return {
    year,
    monthIndex,
    monthLabel: firstDay.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
    startOffset,
    days,
  };
}

// ============================================================================
// MAIN APPLICATION COMPONENT (WITH LIVE FIREBASE FIRESTORE SYNC)
// ============================================================================
export default function App() {
  const [roster, setRoster] = useState(INITIAL_ROSTER);
  const [activeUserName, setActiveUserName] = useState('Picirilli, I');
  const [activeTab, setActiveTab] = useState('calendar');

  // Cloud Sync State
  const [syncStatus, setSyncStatus] = useState('connecting'); // 'connecting' | 'synced' | 'offline'

  // AIRF & Quarterly Tracking
  const [airfFiles, setAirfFiles] = useState(INITIAL_AIRF_FILES);
  const [quarterLabel, setQuarterLabel] = useState('Q1 FY27');
  const [quarterStartDate, setQuarterStartDate] = useState('2026-10-01');
  const [newAirfCode, setNewAirfCode] = useState('AIRF 27-13');
  const [newAirfTitle, setNewAirfTitle] = useState('');
  const [newAirfSummary, setNewAirfSummary] = useState('');
  const [newAirfDate, setNewAirfDate] = useState(TODAY_DATE);
  const [airfFilter, setAirfFilter] = useState('ALL');

  // Periods, Requests, Flex Bids
  const [periods, setPeriods] = useState(INITIAL_PERIODS);
  const [requests, setRequests] = useState(INITIAL_REQUESTS);
  const [flexBids, setFlexBids] = useState(INITIAL_FLEX_BIDS);

  // Month index in ALLOWED_MONTHS (2 = December 2026)
  const [monthIdx, setMonthIdx] = useState(2);

  // Selected Period Modal (Scheduled Bid)
  const [selectedPeriodId, setSelectedPeriodId] = useState(null);
  const [bidSeat, setBidSeat] = useState('Seat 2 (PI)');
  const [bidNotes, setBidNotes] = useState('');

  // Selected Flex Day Modal (Unscheduled Tue-Fri)
  const [selectedFlexDate, setSelectedFlexDate] = useState(null);
  const [flexPeriods, setFlexPeriods] = useState(['2', '3']);
  const [flexSeat, setFlexSeat] = useState('Seat 2 (PI)');
  const [flexNotes, setFlexNotes] = useState('');

  // Tab 3: Shell Builder State
  const [builderDates, setBuilderDates] = useState(['2026-12-17', '2026-12-21']);
  const [builderLines, setBuilderLines] = useState([
    { code: 'A', label: 'Line A', enabled: true, airframeType: 'Type 1' },
    { code: 'B', label: 'Line B', enabled: true, airframeType: 'Type 1' },
    { code: 'C', label: 'Line C', enabled: false, airframeType: 'Type 2' },
  ]);
  const [builderPeriodNums, setBuilderPeriodNums] = useState(['2', '3', '4']);

  // Output Calendar / Quarterly Approval Modal
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportHorizon, setExportHorizon] = useState('1M');
  const [exportStartIdx, setExportStartIdx] = useState(2);
  const [sigName, setSigName] = useState('');
  const [sigTitle, setSigTitle] = useState('Approving Authority / Flight Operations');
  const [sigDate, setSigDate] = useState(TODAY_DATE);

  // Tab 4: Cancel Period Modal
  const [cancelPeriodId, setCancelPeriodId] = useState(null);
  const [cancelReason, setCancelReason] = useState('Weather');
  const [cancelCustom, setCancelCustom] = useState('');

  // Tab 6: Roster Add Form
  const [newCrewName, setNewCrewName] = useState('');
  const [newCrewRole, setNewCrewRole] = useState('Crew');

  // Toast Message
  const [toast, setToast] = useState(null);
  const notify = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  // ==========================================================================
  // REAL-TIME FIREBASE FIRESTORE LISTENER & CLOUD WRITER
  // ==========================================================================
  useEffect(() => {
    const stateDocRef = doc(db, 'scheduler_state', 'live_v2');
    const unsubscribe = onSnapshot(
      stateDocRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          if (data.roster) setRoster(data.roster);
          if (data.airfFiles) setAirfFiles(data.airfFiles);
          if (data.quarterLabel) setQuarterLabel(data.quarterLabel);
          if (data.quarterStartDate) setQuarterStartDate(data.quarterStartDate);
          if (data.periods) setPeriods(data.periods);
          if (data.requests) setRequests(data.requests);
          if (data.flexBids) setFlexBids(data.flexBids);
        } else {
          // First-time launch: seed Firestore with initial baseline state
          setDoc(stateDocRef, {
            roster: INITIAL_ROSTER,
            airfFiles: INITIAL_AIRF_FILES,
            quarterLabel: 'Q1 FY27',
            quarterStartDate: '2026-10-01',
            periods: INITIAL_PERIODS,
            requests: INITIAL_REQUESTS,
            flexBids: INITIAL_FLEX_BIDS,
            updatedAt: new Date().toISOString(),
          });
        }
        setSyncStatus('synced');
      },
      (err) => {
        console.error('Firestore sync error:', err);
        setSyncStatus('offline');
      }
    );
    return () => unsubscribe();
  }, []);

  const syncToCloud = async (patch) => {
    try {
      await setDoc(
        doc(db, 'scheduler_state', 'live_v2'),
        { ...patch, updatedAt: new Date().toISOString() },
        { merge: true }
      );
      setSyncStatus('synced');
    } catch (err) {
      console.error('Failed to sync update to Firestore:', err);
      setSyncStatus('offline');
      notify('Cloud sync failed — check Firebase config or Firestore rules.', 'error');
    }
  };

  // Derived Readiness & Role Access
  const latestAirf = useMemo(() => {
    if (!airfFiles.length) return null;
    return [...airfFiles].sort((a, b) => b.dateIssued.localeCompare(a.dateIssued))[0];
  }, [airfFiles]);

  const readinessMap = useMemo(() => {
    const map = {};
    roster.forEach((m) => {
      map[m.name] = evaluateCrewReadiness(m, latestAirf?.dateIssued || '', quarterStartDate);
    });
    return map;
  }, [roster, latestAirf, quarterStartDate]);

  const noGoCount = useMemo(
    () => Object.values(readinessMap).filter((r) => !r.isGo).length,
    [readinessMap]
  );

  const activeUser = useMemo(
    () => roster.find((u) => u.name === activeUserName) || roster[0],
    [roster, activeUserName]
  );
  const activeReadiness = readinessMap[activeUser.name];

  const isSchedulerAdmin = activeUser.roleTier === 'Scheduler Admin';
  const isApprover = activeUser.roleTier === 'Approver';
  const canApprove = isSchedulerAdmin || isApprover;

  const activeMonthObj = ALLOWED_MONTHS[monthIdx];
  const monthGrid = useMemo(
    () => getMonthGrid(activeMonthObj.year, activeMonthObj.month),
    [activeMonthObj]
  );

  const periodsByDate = useMemo(() => {
    const map = {};
    periods.forEach((p) => {
      if (!map[p.date]) map[p.date] = [];
      map[p.date].push(p);
    });
    return map;
  }, [periods]);

  const flexByDate = useMemo(() => {
    const map = {};
    flexBids.forEach((f) => {
      if (!map[f.date]) map[f.date] = [];
      map[f.date].push(f);
    });
    return map;
  }, [flexBids]);

  const unscheduledFlexSummary = useMemo(() => {
    return Object.keys(flexByDate)
      .filter((d) => !(periodsByDate[d] && periodsByDate[d].length > 0))
      .sort()
      .map((dateStr) => {
        const bids = flexByDate[dateStr] || [];
        const pSet = new Set();
        bids.forEach((b) => b.periods.forEach((p) => pSet.add(p)));
        return {
          dateStr,
          label: new Date(dateStr + 'T12:00:00').toLocaleDateString('en-US', {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
          }),
          bids,
          periodsRequested: Array.from(pSet).sort(),
        };
      });
  }, [flexByDate, periodsByDate]);

  // Shell Builder Hours Preview
  const shellStats = useMemo(() => {
    const prefix = `${activeMonthObj.year}-${String(activeMonthObj.month + 1).padStart(2, '0')}`;
    const existingActive = periods.filter(
      (p) => p.date.startsWith(prefix) && p.status !== 'CANCELLED'
    ).length;
    const newPeriods =
      builderDates.length *
      builderLines.filter((l) => l.enabled).length *
      builderPeriodNums.length;
    return {
      existingActive,
      existingHours: existingActive * 2.0,
      newPeriods,
      newHours: newPeriods * 2.0,
      projectedPeriods: existingActive + newPeriods,
      projectedHours: (existingActive + newPeriods) * 2.0,
    };
  }, [activeMonthObj, periods, builderDates, builderLines, builderPeriodNums]);

  // Execution Metrics
  const execMetrics = useMemo(() => {
    let schedHrs = 0;
    let execHrs = 0;
    let execCount = 0;
    let cancelCount = 0;
    const reasons = {};
    const crewTally = {};

    periods.forEach((p) => {
      schedHrs += Number(p.scheduledHours || 0);
      if (p.status === 'CANCELLED' || p.executionState === 'CANCELLED') {
        cancelCount += 1;
        const r = p.cancelReason || 'Other';
        reasons[r] = (reasons[r] || 0) + 1;
      }
      if (p.executionState === 'EXECUTED') {
        execCount += 1;
        const h = Number(p.executedHours || 0);
        execHrs += h;
        Object.entries(p.assignedCrew).forEach(([seat, name]) => {
          if (!name) return;
          if (!crewTally[name]) crewTally[name] = { name, periods: 0, hours: 0, seats: new Set() };
          crewTally[name].periods += 1;
          crewTally[name].hours += h;
          crewTally[name].seats.add(seat);
        });
      }
    });

    return {
      schedHrs,
      execHrs,
      execCount,
      cancelCount,
      reasons,
      crewList: Object.values(crewTally).sort((a, b) => b.periods - a.periods),
    };
  }, [periods]);

  // Export Months Bundle (1M or 3M Quarterly)
  const exportBundle = useMemo(() => {
    const count = exportHorizon === '3M' ? 3 : 1;
    const list = [];
    let totalPeriods = 0;
    let totalDays = 0;

    for (let i = 0; i < count; i++) {
      const mSlot = ALLOWED_MONTHS[Math.min(exportStartIdx + i, ALLOWED_MONTHS.length - 1)];
      const grid = getMonthGrid(mSlot.year, mSlot.month);
      const prefix = `${mSlot.year}-${String(mSlot.month + 1).padStart(2, '0')}`;
      const activeP = periods.filter(
        (p) => p.date.startsWith(prefix) && p.status !== 'CANCELLED'
      );
      const activeDates = Array.from(new Set(activeP.map((p) => p.date))).sort();
      totalPeriods += activeP.length;
      totalDays += activeDates.length;
      list.push({
        grid,
        prefix,
        activeDates,
        periodsCount: activeP.length,
        hours: activeP.length * 2.0,
      });
    }

    const rangeLabel =
      list.length === 1
        ? list[0].grid.monthLabel
        : `${list[0].grid.monthLabel} – ${list[list.length - 1].grid.monthLabel}`;

    return {
      months: list,
      rangeLabel,
      totalPeriods,
      totalDays,
      totalHours: totalPeriods * 2.0,
    };
  }, [exportHorizon, exportStartIdx, periods]);

  // ==========================================================================
  // HANDLERS (ALL SYNCED TO FIRESTORE)
  // ==========================================================================
  const handleUserChange = (name) => {
    setActiveUserName(name);
    const u = roster.find((x) => x.name === name);
    if (!u) return;
    if ((activeTab === 'builder' || activeTab === 'roster') && u.roleTier !== 'Scheduler Admin') {
      setActiveTab('calendar');
    } else if ((activeTab === 'approvals' || activeTab === 'execution') && u.roleTier === 'Crew') {
      setActiveTab('calendar');
    }
    notify(`Signed in as ${u.name} (${u.roleTier})`);
  };

  const handleAcknowledgeNi = (memberId, dateVal = TODAY_DATE) => {
    const target = roster.find((m) => m.id === memberId);
    if (!target) return;
    if (!canApprove && target.name !== activeUser.name) {
      notify('You can only log your own New Information Read Date.', 'error');
      return;
    }
    const nextRoster = roster.map((m) =>
      m.id === memberId ? { ...m, niReadDate: dateVal } : m
    );
    setRoster(nextRoster);
    syncToCloud({ roster: nextRoster });
    notify(`Logged New Information Read Date (${dateVal}) for ${target.name}.`);
  };

  const handleCurrencyChange = (memberId, field, val) => {
    if (!canApprove) return;
    const nextRoster = roster.map((m) =>
      m.id === memberId ? { ...m, [field]: val } : m
    );
    setRoster(nextRoster);
    syncToCloud({ roster: nextRoster });
  };

  const handlePostAirf = (e) => {
    e.preventDefault();
    if (!canApprove || !newAirfCode.trim() || !newAirfTitle.trim()) return;
    const item = {
      id: `airf-${Date.now()}`,
      code: newAirfCode.trim(),
      title: newAirfTitle.trim(),
      summary: newAirfSummary.trim() || 'Review offline on accredited unit reading board.',
      dateIssued: newAirfDate,
    };
    const nextAirfFiles = [item, ...airfFiles];
    setAirfFiles(nextAirfFiles);
    syncToCloud({ airfFiles: nextAirfFiles });
    setNewAirfCode(`AIRF 27-${airfFiles.length + 2}`);
    setNewAirfTitle('');
    setNewAirfSummary('');
    notify(`Published ${item.code} (${item.dateIssued}). Crew flagged NO-GO until acknowledged.`);
  };

  // Scheduled Period Bidding
  const handleSubmitBid = (e) => {
    e.preventDefault();
    const period = periods.find((p) => p.id === selectedPeriodId);
    if (!period || period.status !== 'OPEN') return;
    if (period.assignedCrew[bidSeat]) {
      notify(`${bidSeat} is already assigned.`, 'error');
      return;
    }
    const dup = requests.some(
      (r) =>
        r.periodId === period.id &&
        r.crewName === activeUser.name &&
        r.seat === bidSeat &&
        r.status === 'PENDING'
    );
    if (dup) {
      notify('You already have a pending bid for this seat.', 'error');
      return;
    }
    const nextRequests = [
      {
        id: `req-${Date.now()}`,
        periodId: period.id,
        crewName: activeUser.name,
        seat: bidSeat,
        notes: bidNotes.trim() || `Available for ${period.periodLabel}`,
        status: 'PENDING',
      },
      ...requests,
    ];
    setRequests(nextRequests);
    syncToCloud({ requests: nextRequests });
    setBidNotes('');
    notify(`Submitted bid for ${period.periodCode} (${bidSeat}). Period remains OPEN.`);
  };

  const handleWithdrawBid = (reqId) => {
    const nextRequests = requests.filter((r) => r.id !== reqId);
    setRequests(nextRequests);
    syncToCloud({ requests: nextRequests });
    notify('Bid withdrawn.');
  };

  // Unscheduled Tue-Fri Flex Bidding
  const handleSaveFlexBid = (e) => {
    e.preventDefault();
    if (!selectedFlexDate || flexPeriods.length === 0) {
      notify('Select at least one period (1–4).', 'error');
      return;
    }
    const existing = flexBids.find(
      (f) => f.date === selectedFlexDate && f.crewName === activeUser.name
    );
    let nextFlexBids;
    if (existing) {
      nextFlexBids = flexBids.map((f) =>
        f.id === existing.id
          ? {
              ...f,
              periods: [...flexPeriods],
              seat: flexSeat,
              notes: flexNotes.trim() || 'Available if flying day shifts',
            }
          : f
      );
      notify(`Updated Flex Availability for ${selectedFlexDate}.`);
    } else {
      nextFlexBids = [
        {
          id: `flex-${Date.now()}`,
          date: selectedFlexDate,
          crewName: activeUser.name,
          periods: [...flexPeriods],
          seat: flexSeat,
          notes: flexNotes.trim() || 'Available if flying day shifts',
        },
        ...flexBids,
      ];
      notify(`Submitted Flex Availability for ${selectedFlexDate}.`);
    }
    setFlexBids(nextFlexBids);
    syncToCloud({ flexBids: nextFlexBids });
    setFlexNotes('');
  };

  const handleWithdrawFlex = (flexId) => {
    const nextFlexBids = flexBids.filter((f) => f.id !== flexId);
    setFlexBids(nextFlexBids);
    syncToCloud({ flexBids: nextFlexBids });
    notify('Withdrew Flex Availability offer.');
  };

  // Shell Builder & Flex Promote
  const createPeriodsForDates = (datesList, linesList, periodNumsList) => {
    const existingIds = new Set(periods.map((p) => p.id));
    const created = [];
    datesList.forEach((dStr) => {
      linesList.forEach((line) => {
        periodNumsList.forEach((pNum) => {
          const bucket = PERIOD_BUCKETS.find((b) => b.num === pNum);
          const pCode = `${pNum}${line.code}`;
          const id = `${dStr}-${pCode}`;
          if (!existingIds.has(id)) {
            created.push({
              id,
              date: dStr,
              lineLabel: line.label,
              lineCode: line.code,
              airframeCategory: line.airframeType,
              periodNum: pNum,
              periodCode: pCode,
              periodLabel: bucket.label,
              windowTag: bucket.windowTag,
              status: 'OPEN',
              cancelReason: '',
              scheduledHours: 2.0,
              executedHours: 0,
              executionState: 'SCHEDULED',
              assignedCrew: createEmptySeats(),
            });
          }
        });
      });
    });

    if (!created.length) return { createdCount: 0, importedCount: 0 };

    const importedReqs = [];
    const consumedFlexIds = new Set();
    datesList.forEach((dStr) => {
      flexBids
        .filter((f) => f.date === dStr)
        .forEach((fb) => {
          fb.periods.forEach((pNum) => {
            const match = created.find((c) => c.date === dStr && c.periodNum === pNum);
            if (match) {
              consumedFlexIds.add(fb.id);
              importedReqs.push({
                id: `req-imp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                periodId: match.id,
                crewName: fb.crewName,
                seat: fb.seat,
                notes: `[Flex Bid Imported] ${fb.notes}`,
                status: 'PENDING',
              });
            }
          });
        });
    });

    const nextPeriods = [...periods, ...created].sort((a, b) => a.id.localeCompare(b.id));
    const nextRequests = importedReqs.length ? [...importedReqs, ...requests] : requests;
    const nextFlexBids = consumedFlexIds.size
      ? flexBids.filter((f) => !consumedFlexIds.has(f.id))
      : flexBids;

    setPeriods(nextPeriods);
    if (importedReqs.length) setRequests(nextRequests);
    if (consumedFlexIds.size) setFlexBids(nextFlexBids);

    syncToCloud({
      periods: nextPeriods,
      requests: nextRequests,
      flexBids: nextFlexBids,
    });

    return { createdCount: created.length, importedCount: importedReqs.length };
  };

  const handlePublishShell = () => {
    const activeLines = builderLines.filter((l) => l.enabled);
    if (!builderDates.length || !activeLines.length || !builderPeriodNums.length) {
      notify('Select at least 1 date, 1 line, and 1 period.', 'error');
      return;
    }
    const { createdCount, importedCount } = createPeriodsForDates(
      builderDates,
      activeLines,
      builderPeriodNums
    );
    if (!createdCount) {
      notify('Selected slots already exist on the calendar.', 'error');
      return;
    }
    notify(
      importedCount
        ? `Published ${createdCount} OPEN period(s) and imported ${importedCount} Flex Bid(s)!`
        : `Published ${createdCount} OPEN period(s) to the Crew Calendar.`
    );
    setActiveTab('calendar');
  };

  const handlePromoteFlexDay = (flexObj) => {
    const activeLines = builderLines.filter((l) => l.enabled);
    const lines = activeLines.length
      ? activeLines
      : [{ code: 'A', label: 'Line A', enabled: true, airframeType: 'Type 1' }];
    const pNums = flexObj.periodsRequested.length ? flexObj.periodsRequested : ['2', '3'];
    const { createdCount, importedCount } = createPeriodsForDates([flexObj.dateStr], lines, pNums);
    notify(
      `Promoted ${flexObj.label}: created ${createdCount} OPEN period(s) & imported ${importedCount} bid(s).`
    );
    setActiveTab('approvals');
  };

  // Approvals, Locking & Cancelling
  const handleApproveBid = (req, lockPeriod = false) => {
    const nextPeriods = periods.map((p) =>
      p.id === req.periodId
        ? {
            ...p,
            assignedCrew: { ...p.assignedCrew, [req.seat]: req.crewName },
            status: lockPeriod ? 'LOCKED' : p.status,
          }
        : p
    );
    const nextRequests = requests.map((r) => {
      if (r.id === req.id) return { ...r, status: 'APPROVED' };
      if (r.periodId === req.periodId && r.seat === req.seat && r.status === 'PENDING') {
        return { ...r, status: 'DECLINED' };
      }
      return r;
    });
    setPeriods(nextPeriods);
    setRequests(nextRequests);
    syncToCloud({ periods: nextPeriods, requests: nextRequests });

    const st = readinessMap[req.crewName];
    if (st && !st.isGo) {
      notify(`Approved ${req.crewName} with NO-GO override (${st.reasons.join(', ')}).`, 'error');
    } else {
      notify(
        lockPeriod
          ? `Approved ${req.crewName} (${req.seat}) and LOCKED period.`
          : `Approved ${req.crewName} (${req.seat}). Period remains OPEN.`
      );
    }
  };

  const handleToggleLock = (periodId) => {
    const nextPeriods = periods.map((p) =>
      p.id === periodId ? { ...p, status: p.status === 'LOCKED' ? 'OPEN' : 'LOCKED' } : p
    );
    setPeriods(nextPeriods);
    syncToCloud({ periods: nextPeriods });
  };

  const handleConfirmCancel = (e) => {
    e.preventDefault();
    if (!cancelPeriodId) return;
    const reasonText =
      cancelReason === 'Other' ? cancelCustom.trim() || 'Other' : cancelReason;
    const nextPeriods = periods.map((p) =>
      p.id === cancelPeriodId
        ? {
            ...p,
            status: 'CANCELLED',
            cancelReason: reasonText,
            executedHours: 0,
            executionState: 'CANCELLED',
          }
        : p
    );
    const nextRequests = requests.map((r) =>
      r.periodId === cancelPeriodId && r.status === 'PENDING'
        ? { ...r, status: 'DECLINED' }
        : r
    );
    setPeriods(nextPeriods);
    setRequests(nextRequests);
    syncToCloud({ periods: nextPeriods, requests: nextRequests });
    setCancelPeriodId(null);
    setCancelCustom('');
    notify(`Period cancelled / turned OFF (${reasonText}).`);
  };

  const handleRestorePeriod = (periodId) => {
    const nextPeriods = periods.map((p) =>
      p.id === periodId
        ? { ...p, status: 'OPEN', cancelReason: '', executionState: 'SCHEDULED' }
        : p
    );
    setPeriods(nextPeriods);
    syncToCloud({ periods: nextPeriods });
    notify('Period restored to OPEN.');
  };

  // Excel (.xls) Export for 1-Month or 3-Month Quarterly Calendar
  const handleExportExcel = (horizonOverride = null) => {
    const h = horizonOverride || exportHorizon;
    const count = h === '3M' ? 3 : 1;
    const monthsList = [];
    let grandPeriods = 0;

    for (let i = 0; i < count; i++) {
      const slot = ALLOWED_MONTHS[Math.min(exportStartIdx + i, ALLOWED_MONTHS.length - 1)];
      const grid = getMonthGrid(slot.year, slot.month);
      const prefix = `${slot.year}-${String(slot.month + 1).padStart(2, '0')}`;
      const activeP = periods.filter(
        (p) => p.date.startsWith(prefix) && p.status !== 'CANCELLED'
      );
      const activeDates = Array.from(new Set(activeP.map((p) => p.date))).sort();
      grandPeriods += activeP.length;
      monthsList.push({ grid, activeDates, count: activeP.length, hours: activeP.length * 2 });
    }

    const title =
      monthsList.length === 1
        ? `${monthsList[0].grid.monthLabel} Flight Schedule`
        : `${monthsList[0].grid.monthLabel} – ${
            monthsList[monthsList.length - 1].grid.monthLabel
          } Quarterly Schedule`;

    let html = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
      <head><meta charset="UTF-8"></head>
      <body>
        <h2>${title} (OPSEC-Sanitized)</h2>
        <p><strong>Total Flight Hours Scheduled:</strong> ${(grandPeriods * 2).toFixed(
          1
        )} hrs (${grandPeriods} Periods x 2.0 hrs)</p>
        <p style="background:#fef3c7;padding:6px;border:1px solid #f59e0b;"><strong>NOTICE: All ground runs and MOCs are IMAA'd during AASF operation hours.</strong></p>
    `;

    monthsList.forEach((m) => {
      html += `<h3>${m.grid.monthLabel} (${m.count} Periods / ${m.hours.toFixed(1)} hrs)</h3>`;
      html += `<table border="1" cellspacing="0" cellpadding="6" style="border-collapse:collapse;width:100%;margin-bottom:16px;">
        <tr style="background:#0f172a;color:#ffffff;">
          <th>Sun</th><th>Mon</th><th>Tue</th><th>Wed</th><th>Thu</th><th>Fri</th><th>Sat</th>
        </tr>`;

      const cells = [];
      for (let i = 0; i < m.grid.startOffset; i++) cells.push(null);
      m.grid.days.forEach((d) => cells.push(d));
      while (cells.length % 7 !== 0) cells.push(null);

      for (let r = 0; r < cells.length; r += 7) {
        html += '<tr>';
        for (let c = 0; c < 7; c++) {
          const dObj = cells[r + c];
          if (!dObj) {
            html += '<td style="background:#f8fafc;"></td>';
          } else {
            const pList = (periodsByDate[dObj.dateStr] || []).filter(
              (p) => p.status !== 'CANCELLED'
            );
            if (!pList.length) {
              html += `<td valign="top">${dObj.day}</td>`;
            } else {
              const summary = pList
                .map((p) => `${p.lineLabel} (${p.airframeCategory}): P${p.periodNum}`)
                .join('<br/>');
              html += `<td valign="top" style="background:#ecfdf5;"><strong>Day ${dObj.day} (${(
                pList.length * 2
              ).toFixed(1)}h)</strong><br/>${summary}</td>`;
            }
          }
        }
        html += '</tr>';
      }
      html += '</table>';
    });

    html += `
      <table border="1" cellspacing="0" cellpadding="8" style="border-collapse:collapse;width:100%;margin-top:16px;">
        <tr style="background:#f1f5f9;">
          <th>Approving Signature</th><th>Title / Position</th><th>Date</th>
        </tr>
        <tr>
          <td height="36">${sigName ? `/s/ ${sigName}` : ''}</td>
          <td>${sigTitle}</td>
          <td>${sigDate}</td>
        </tr>
      </table>
      </body></html>
    `;

    const blob = new Blob([html], { type: 'application/vnd.ms-excel' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download =
      h === '3M' ? 'Quarterly_Flying_Calendar_3Mo.xls' : 'Monthly_Flying_Calendar.xls';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    notify(`Exported editable ${h === '3M' ? '3-Month Quarterly' : 'Monthly'} Excel file (.xls).`);
  };

  // Email Text Builder
  const buildEmailSummary = () => {
    const lines = [
      `FLIGHT SCHEDULE CALENDAR — ${exportBundle.rangeLabel.toUpperCase()}`,
      `Total Flying Days: ${exportBundle.totalDays}`,
      `Total Scheduled Periods: ${exportBundle.totalPeriods}`,
      `Total Flight Hours Scheduled: ${exportBundle.totalHours.toFixed(1)} hrs (2.0 hrs/period)`,
      ``,
      `NOTICE: All ground runs and MOCs are IMAA'd during AASF operation hours.`,
      `------------------------------------------------------------`,
    ];
    exportBundle.months.forEach((m) => {
      lines.push(`${m.grid.monthLabel.toUpperCase()} (${m.periodsCount} periods / ${m.hours.toFixed(1)} hrs):`);
      m.activeDates.forEach((dStr) => {
        const pList = (periodsByDate[dStr] || []).filter((p) => p.status !== 'CANCELLED');
        const desc = pList
          .map((p) => `${p.lineLabel} (${p.airframeCategory}) P${p.periodNum} [${p.windowTag}]`)
          .join(', ');
        lines.push(`  • ${dStr} (${(pList.length * 2).toFixed(1)} hrs): ${desc}`);
      });
      lines.push('');
    });
    lines.push(
      `------------------------------------------------------------`,
      `Approving Signature: ${sigName ? `/s/ ${sigName}` : '________________________'}`,
      `Title / Position:    ${sigTitle}`,
      `Date:                ${sigDate}`
    );
    return lines.join('\n');
  };

  // CSV Exports
  const handleDownloadExecutionCsv = () => {
    const rows = [
      ['DATE', 'PERIOD', 'LINE', 'STATUS', 'EXECUTION', 'SCHED_HRS', 'EXEC_HRS', 'CANCEL_REASON'],
      ...periods.map((p) => [
        p.date,
        p.periodCode,
        p.lineLabel,
        p.status,
        p.executionState,
        p.scheduledHours,
        p.executedHours,
        p.cancelReason || '',
      ]),
      [],
      ['CREW_MEMBER', 'PERIODS_FLOWN', 'HOURS_EXECUTED'],
      ...execMetrics.crewList.map((c) => [c.name, c.periods, c.hours.toFixed(1)]),
    ];
    const csv = 'data:text/csv;charset=utf-8,' + rows.map((r) => r.join(',')).join('\n');
    const a = document.createElement('a');
    a.href = encodeURI(csv);
    a.download = 'Local_Execution_Metrics.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    notify('Downloaded offline Execution & Utilization CSV.');
  };

  const handlePurgeExecution = () => {
    const nextPeriods = periods.map((p) => ({
      ...p,
      executedHours: 0,
      executionState: p.status === 'CANCELLED' ? 'CANCELLED' : 'SCHEDULED',
    }));
    setPeriods(nextPeriods);
    syncToCloud({ periods: nextPeriods });
    notify('Purged execution hours from cloud state.');
  };

  // Roster Add / Update / Remove
  const handleAddRoster = (e) => {
    e.preventDefault();
    const cleaned = newCrewName.trim();
    if (!cleaned) return;
    if (roster.some((r) => r.name.toLowerCase() === cleaned.toLowerCase())) {
      notify(`${cleaned} is already on the roster.`, 'error');
      return;
    }
    const nextRoster = [
      ...roster,
      {
        id: `u-${Date.now()}`,
        name: cleaned,
        roleTier: newCrewRole,
        niReadDate: '',
        qtrReadDate: '',
        exp7120: '2027-06-30',
        semiCertDue: '2027-03-31',
        exp2992: '2027-06-30',
        expAlse: '2027-06-30',
      },
    ].sort((a, b) => a.name.localeCompare(b.name));
    setRoster(nextRoster);
    syncToCloud({ roster: nextRoster });
    setNewCrewName('');
    notify(`Added ${cleaned} (${newCrewRole}) to roster.`);
  };

  const selectedPeriod = periods.find((p) => p.id === selectedPeriodId) || null;

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 font-sans">
      <style>{`
        @media print {
          .no-print { display: none !important; }
          body { background: #ffffff !important; }
        }
      `}</style>

      {/* TOAST */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-md no-print">
          <div
            className={`flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-xl border text-xs sm:text-sm font-semibold ${
              toast.type === 'error'
                ? 'bg-rose-950 text-rose-100 border-rose-700'
                : 'bg-slate-900 text-emerald-300 border-emerald-500/40'
            }`}
          >
            <Icons.CheckCircle className="w-4 h-4 shrink-0" />
            <span>{toast.msg}</span>
          </div>
        </div>
      )}

      {/* HEADER & ROLE SWITCHER */}
      <header className="bg-slate-950 text-white border-b border-slate-800 sticky top-0 z-30 shadow-md no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
                <Icons.Calendar className="w-5 h-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    <Icons.Shield className="w-3 h-3" /> OPSEC Sanitized • No CUI / No Links
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${
                      syncStatus === 'synced'
                        ? 'bg-sky-500/20 text-sky-300 border-sky-500/30'
                        : syncStatus === 'offline'
                        ? 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                        : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                    }`}
                  >
                    <Icons.Cloud className="w-3 h-3" />
                    {syncStatus === 'synced'
                      ? 'Cloud Synced'
                      : syncStatus === 'offline'
                      ? 'Sync Offline'
                      : 'Connecting...'}
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">
                    {periods.filter((p) => p.status === 'OPEN').length} Open •{' '}
                    {requests.filter((r) => r.status === 'PENDING').length} Bids • {noGoCount}{' '}
                    No-Go
                  </span>
                </div>
                <h1 className="text-base sm:text-lg font-black tracking-tight text-white mt-0.5">
                  Flight Period Availability & Ops Scheduler (v2)
                </h1>
              </div>
            </div>

            {/* Active User & Role Switcher */}
            <div className="flex flex-wrap items-center gap-2 bg-slate-900 px-3 py-2 rounded-xl border border-slate-700">
              <Icons.Users className="w-4 h-4 text-emerald-400 shrink-0" />
              <select
                value={activeUserName}
                onChange={(e) => handleUserChange(e.target.value)}
                aria-label="Active User"
                className="bg-slate-950 text-white text-xs sm:text-sm font-bold px-2.5 py-1 rounded-lg border border-slate-600 focus:outline-none focus:border-emerald-400"
              >
                <optgroup label="Scheduler Admin">
                  {roster
                    .filter((u) => u.roleTier === 'Scheduler Admin')
                    .map((u) => (
                      <option key={u.id} value={u.name}>
                        {u.name} ({readinessMap[u.name]?.statusLabel})
                      </option>
                    ))}
                </optgroup>
                <optgroup label="Approver">
                  {roster
                    .filter((u) => u.roleTier === 'Approver')
                    .map((u) => (
                      <option key={u.id} value={u.name}>
                        {u.name} ({readinessMap[u.name]?.statusLabel})
                      </option>
                    ))}
                </optgroup>
                <optgroup label="Crew">
                  {roster
                    .filter((u) => u.roleTier === 'Crew')
                    .map((u) => (
                      <option key={u.id} value={u.name}>
                        {u.name} ({readinessMap[u.name]?.statusLabel})
                      </option>
                    ))}
                </optgroup>
              </select>

              <span
                className={`text-[10px] font-black uppercase px-2 py-1 rounded ${
                  activeReadiness?.isGo
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'bg-rose-600 text-white'
                }`}
              >
                {activeReadiness?.statusLabel}
              </span>

              <span className="text-[10px] font-extrabold uppercase px-2 py-1 rounded bg-slate-800 text-amber-300 border border-slate-700">
                {activeUser.roleTier}
              </span>
            </div>
          </div>

          {/* ROLE-GATED NAVIGATION TABS */}
          <nav className="flex flex-wrap items-center gap-1.5 mt-3.5 pt-3 border-t border-slate-800">
            <button
              onClick={() => setActiveTab('calendar')}
              className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition ${
                activeTab === 'calendar'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              1. Crew Calendar
            </button>

            <button
              onClick={() => setActiveTab('airf')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition ${
                activeTab === 'airf'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <span>2. AIRF & Currency Go/No-Go</span>
              {noGoCount > 0 && (
                <span className="px-1.5 py-0.2 text-[10px] font-black rounded-full bg-rose-600 text-white">
                  {noGoCount}
                </span>
              )}
            </button>

            {isSchedulerAdmin && (
              <button
                onClick={() => setActiveTab('builder')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition ${
                  activeTab === 'builder'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                <span>3. Shell Builder</span>
                {unscheduledFlexSummary.length > 0 && (
                  <span className="px-1.5 py-0.2 text-[10px] font-black rounded-full bg-indigo-500 text-white">
                    {unscheduledFlexSummary.length} Flex
                  </span>
                )}
              </button>
            )}

            {canApprove && (
              <button
                onClick={() => setActiveTab('approvals')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition ${
                  activeTab === 'approvals'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                <span>4. Approval & Lock</span>
                <span className="px-1.5 py-0.2 text-[10px] font-black rounded-full bg-amber-400 text-slate-950">
                  {requests.filter((r) => r.status === 'PENDING').length}
                </span>
              </button>
            )}

            {canApprove && (
              <button
                onClick={() => setActiveTab('execution')}
                className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition ${
                  activeTab === 'execution'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                5. Execution & Local Metrics
              </button>
            )}

            {isSchedulerAdmin && (
              <button
                onClick={() => setActiveTab('roster')}
                className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition ${
                  activeTab === 'roster'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                6. Roster & Roles ({roster.length})
              </button>
            )}
          </nav>
        </div>
      </header>

      {/* MAIN BODY */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 no-print">
        {/* =================================================================== */}
        {/* TAB 1: CREW FLIGHT CALENDAR                                         */}
        {/* =================================================================== */}
        {activeTab === 'calendar' && (
          <div className="space-y-5">
            {!activeReadiness?.isGo ? (
              <div className="bg-rose-950 text-white rounded-2xl p-4 sm:p-5 border border-rose-700 shadow-md flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <Icons.AlertTriangle className="w-6 h-6 text-rose-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black uppercase px-2 py-0.5 rounded bg-rose-600">
                        FLIGHT STATUS: NO-GO
                      </span>
                      <span className="text-xs font-mono text-rose-200">{activeUser.name}</span>
                    </div>
                    <p className="text-sm font-bold mt-1">
                      Flagged Items: {activeReadiness?.reasons.join(' • ')}
                    </p>
                    <p className="text-xs text-rose-200 mt-0.5">
                      {!activeReadiness?.niValid && latestAirf
                        ? `Latest notice ${latestAirf.code} ("${latestAirf.title}") issued ${latestAirf.dateIssued}. Review offline and acknowledge below.`
                        : 'Contact Operations / Standardization to update expired currency or quarterly dates.'}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  {!activeReadiness?.niValid && (
                    <button
                      onClick={() => handleAcknowledgeNi(activeUser.id, TODAY_DATE)}
                      className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs transition"
                    >
                      Acknowledge New Info Read Today
                    </button>
                  )}
                  <button
                    onClick={() => setActiveTab('airf')}
                    className="px-3.5 py-2.5 rounded-xl bg-rose-900 hover:bg-rose-800 text-rose-100 border border-rose-700 text-xs font-bold"
                  >
                    Open AIRF & Currency →
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-emerald-950 text-emerald-100 rounded-2xl px-4 py-3 border border-emerald-800 flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 font-bold">
                  <Icons.CheckCircle className="w-4 h-4 text-emerald-400" />
                  FLIGHT STATUS: GO — All AIRF reading files and currency dates are current for{' '}
                  {activeUser.name}.
                </span>
              </div>
            )}

            <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setMonthIdx((i) => Math.max(0, i - 1))}
                  disabled={monthIdx === 0}
                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 disabled:opacity-40"
                >
                  <Icons.ChevronLeft className="w-4 h-4" />
                </button>
                <h2 className="text-lg font-black text-slate-900 min-w-[175px] text-center">
                  {monthGrid.monthLabel}
                </h2>
                <button
                  onClick={() => setMonthIdx((i) => Math.min(ALLOWED_MONTHS.length - 1, i + 1))}
                  disabled={monthIdx === ALLOWED_MONTHS.length - 1}
                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 disabled:opacity-40"
                >
                  <Icons.ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200">
                  OPEN (Click to Bid)
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-800 border border-indigo-200">
                  Flex Availability (+Bid Tue–Fri)
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-slate-900 text-amber-300">LOCKED</span>
                <span className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-800 border border-rose-200">
                  CANCELLED
                </span>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="grid grid-cols-7 bg-slate-900 text-slate-200 text-xs font-bold uppercase text-center py-2.5">
                <div>Sun</div>
                <div>Mon</div>
                <div>Tue</div>
                <div>Wed</div>
                <div>Thu</div>
                <div>Fri</div>
                <div>Sat</div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-7 divide-y md:divide-y-0 md:divide-x divide-slate-200">
                {Array.from({ length: monthGrid.startOffset }).map((_, i) => (
                  <div
                    key={`empty-${i}`}
                    className="hidden md:block bg-slate-50/70 min-h-[175px] border-b border-slate-200"
                  />
                ))}

                {monthGrid.days.map((dObj) => {
                  const dayPeriods = periodsByDate[dObj.dateStr] || [];
                  const hasPeriods = dayPeriods.length > 0;
                  const isTueFri = dObj.dayOfWeek >= 2 && dObj.dayOfWeek <= 5;
                  const isFlexEligible = !hasPeriods && isTueFri;
                  const dayFlex = flexByDate[dObj.dateStr] || [];

                  return (
                    <div
                      key={dObj.dateStr}
                      className={`min-h-[180px] p-2.5 flex flex-col justify-between border-b border-slate-200 ${
                        isFlexEligible ? 'bg-indigo-50/20' : 'bg-white'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span
                            className={`text-xs font-black ${
                              hasPeriods
                                ? 'w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center'
                                : 'text-slate-500'
                            }`}
                          >
                            {dObj.day}
                          </span>
                          <span className="text-[11px] text-slate-400 md:hidden">
                            {dObj.weekday}
                          </span>
                        </div>

                        {hasPeriods && (
                          <div className="space-y-1.5">
                            {dayPeriods.map((p) => {
                              const pendingCount = requests.filter(
                                (r) => r.periodId === p.id && r.status === 'PENDING'
                              ).length;
                              const isLocked = p.status === 'LOCKED';
                              const isCancelled = p.status === 'CANCELLED';

                              return (
                                <button
                                  key={p.id}
                                  onClick={() => {
                                    setSelectedPeriodId(p.id);
                                    const openSeat =
                                      SEAT_KEYS.find((k) => !p.assignedCrew[k]) || 'Seat 1 (PC)';
                                    setBidSeat(openSeat);
                                  }}
                                  className={`w-full text-left p-2 rounded-xl border transition ${
                                    isCancelled
                                      ? 'bg-rose-50 border-rose-200 text-rose-900 opacity-80'
                                      : isLocked
                                      ? 'bg-slate-900 border-slate-700 text-white'
                                      : 'bg-emerald-50/80 hover:bg-emerald-100 border-emerald-200 text-slate-900'
                                  }`}
                                >
                                  <div className="flex items-center justify-between text-[11px] font-black">
                                    <span className={isCancelled ? 'line-through' : ''}>
                                      {p.periodCode} • {p.lineLabel}
                                    </span>
                                    <span
                                      className={`text-[9px] px-1.5 py-0.5 rounded font-extrabold ${
                                        isCancelled
                                          ? 'bg-rose-600 text-white'
                                          : isLocked
                                          ? 'bg-amber-400/20 text-amber-300'
                                          : 'bg-emerald-600 text-white'
                                      }`}
                                    >
                                      {isCancelled ? 'OFF' : p.status}
                                    </span>
                                  </div>
                                  <div
                                    className={`text-[10px] font-mono mt-0.5 ${
                                      isLocked ? 'text-slate-300' : 'text-slate-600'
                                    }`}
                                  >
                                    {p.periodLabel} ({p.windowTag}) • {p.airframeCategory}
                                  </div>
                                  {!isCancelled && (
                                    <div className="flex gap-1 mt-1.5">
                                      {SEAT_KEYS.map((s, idx) => (
                                        <span
                                          key={s}
                                          className={`text-[9px] font-bold px-1 rounded ${
                                            p.assignedCrew[s]
                                              ? 'bg-emerald-600 text-white'
                                              : isLocked
                                              ? 'bg-slate-800 text-slate-400'
                                              : 'bg-white text-slate-500 border border-slate-200'
                                          }`}
                                        >
                                          S{idx + 1}
                                        </span>
                                      ))}
                                      {pendingCount > 0 && !isLocked && (
                                        <span className="ml-auto text-[9px] font-extrabold px-1.5 rounded bg-amber-200 text-amber-900">
                                          {pendingCount} bid{pendingCount > 1 ? 's' : ''}
                                        </span>
                                      )}
                                    </div>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {isFlexEligible && (
                          <button
                            onClick={() => {
                              setSelectedFlexDate(dObj.dateStr);
                              const mine = dayFlex.find((f) => f.crewName === activeUser.name);
                              if (mine) {
                                setFlexPeriods(mine.periods);
                                setFlexSeat(mine.seat);
                                setFlexNotes(mine.notes);
                              } else {
                                setFlexPeriods(['2', '3']);
                                setFlexSeat('Seat 2 (PI)');
                                setFlexNotes('');
                              }
                            }}
                            className="w-full text-left p-2.5 rounded-xl border border-dashed border-indigo-300 bg-white hover:bg-indigo-50 transition"
                          >
                            <div className="text-[10px] font-black uppercase text-indigo-700">
                              + Flex Availability (+Bid)
                            </div>
                            <div className="text-[10px] text-slate-500">
                              Unscheduled {dObj.weekday}
                            </div>
                            {dayFlex.length > 0 && (
                              <div className="mt-1.5 inline-block text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-800">
                                {dayFlex.length} Crew Avail
                              </div>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* =================================================================== */}
        {/* TAB 2: AIRF & CURRENCY GO / NO-GO                                   */}
        {/* =================================================================== */}
        {activeTab === 'airf' && (
          <div className="space-y-6">
            <div className="bg-slate-950 text-white rounded-2xl p-5 border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-400 font-bold">
                  OPSEC-Safe Reading & Currency Tracker • Zero External Links
                </div>
                <h2 className="text-lg font-black mt-0.5">
                  AIRF Reading Card File & Currency Go/No-Go Matrix
                </h2>
                <p className="text-xs text-slate-300 mt-1 max-w-2xl">
                  Crew members update only their own <strong>New Info (N.I.) Read Date</strong>.
                  Quarterly Read turns <span className="text-rose-400 font-bold">RED</span> after 14
                  days past Quarter Start ({quarterStartDate}), and Ops/Admin controls all currency
                  dates.
                </p>
              </div>
              <div className="bg-slate-900 border border-slate-700 rounded-xl p-3 text-xs space-y-1.5 shrink-0">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-slate-400">Quarter:</span>
                  <span className="font-bold text-emerald-300">{quarterLabel}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-slate-400">Quarter Start:</span>
                  {canApprove ? (
                    <input
                      type="date"
                      value={quarterStartDate}
                      onChange={(e) => {
                        setQuarterStartDate(e.target.value);
                        syncToCloud({ quarterStartDate: e.target.value });
                      }}
                      className="bg-slate-950 border border-slate-600 rounded px-2 py-0.5 font-mono text-white"
                    />
                  ) : (
                    <span className="font-mono font-bold">{quarterStartDate}</span>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                      <Icons.BookOpen className="w-4 h-4 text-emerald-600" />
                      Active Reading Files ({airfFiles.length} Notices • Zero Hyperlinks)
                    </h3>
                    <p className="text-xs text-slate-500">
                      Latest Issued: <strong>{latestAirf?.code}</strong> on{' '}
                      <strong>{latestAirf?.dateIssued}</strong>
                    </p>
                  </div>
                  <button
                    onClick={() => handleAcknowledgeNi(activeUser.id, TODAY_DATE)}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black"
                  >
                    Mark My N.I. Read Today ({TODAY_DATE})
                  </button>
                </div>

                <div className="max-h-60 overflow-y-auto divide-y divide-slate-200 border border-slate-200 rounded-xl">
                  {airfFiles.map((f, i) => (
                    <div
                      key={f.id}
                      className={`px-4 py-2.5 flex items-center justify-between gap-3 text-xs ${
                        i === 0 ? 'bg-amber-50/70' : ''
                      }`}
                    >
                      <div>
                        <span className="font-mono font-black text-slate-900">{f.code}</span> —{' '}
                        <span className="font-bold text-slate-800">{f.title}</span>
                        <div className="text-[11px] text-slate-500">{f.summary}</div>
                      </div>
                      <span className="font-mono font-bold text-slate-700 bg-slate-100 px-2 py-1 rounded shrink-0">
                        {f.dateIssued}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                <h3 className="text-sm font-black text-slate-900 border-b border-slate-100 pb-2.5">
                  + Post New AIRF Notice (Ops / Admin)
                </h3>
                {canApprove ? (
                  <form onSubmit={handlePostAirf} className="mt-3 space-y-2.5 text-xs">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="font-bold block mb-1">File Code</label>
                        <input
                          type="text"
                          value={newAirfCode}
                          onChange={(e) => setNewAirfCode(e.target.value)}
                          className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 font-mono font-bold"
                        />
                      </div>
                      <div>
                        <label className="font-bold block mb-1">Date Issued</label>
                        <input
                          type="date"
                          value={newAirfDate}
                          onChange={(e) => setNewAirfDate(e.target.value)}
                          className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 font-mono"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="font-bold block mb-1">Title (No URLs / No CUI)</label>
                      <input
                        type="text"
                        value={newAirfTitle}
                        onChange={(e) => setNewAirfTitle(e.target.value)}
                        placeholder="e.g., Cold Weather Preflight Update"
                        className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="font-bold block mb-1">Brief Summary</label>
                      <input
                        type="text"
                        value={newAirfSummary}
                        onChange={(e) => setNewAirfSummary(e.target.value)}
                        placeholder="e.g., Read offline on unit reading board"
                        className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-black text-xs"
                    >
                      Publish New AIRF Notice
                    </button>
                  </form>
                ) : (
                  <p className="mt-3 text-xs text-slate-500">
                    Only Approvers and Scheduler Admins can post new AIRF notices or modify
                    currency expiration dates.
                  </p>
                )}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-black text-slate-900">
                  Crew Currency & Reading Matrix (Ref Date: {TODAY_DATE})
                </h3>
                <div className="flex gap-1.5 text-xs font-bold">
                  <button
                    onClick={() => setAirfFilter('ALL')}
                    className={`px-3 py-1 rounded-lg border ${
                      airfFilter === 'ALL' ? 'bg-slate-900 text-white' : 'bg-white text-slate-700'
                    }`}
                  >
                    All ({roster.length})
                  </button>
                  <button
                    onClick={() => setAirfFilter('NOGO')}
                    className={`px-3 py-1 rounded-lg border ${
                      airfFilter === 'NOGO' ? 'bg-rose-600 text-white' : 'bg-white text-rose-700'
                    }`}
                  >
                    NO-GO ({noGoCount})
                  </button>
                  <button
                    onClick={() => setAirfFilter('GO')}
                    className={`px-3 py-1 rounded-lg border ${
                      airfFilter === 'GO'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-white text-emerald-700'
                    }`}
                  >
                    GO ({roster.length - noGoCount})
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse border border-slate-300 text-xs">
                  <thead>
                    <tr className="bg-slate-900 text-white uppercase font-extrabold">
                      <th className="border border-slate-700 px-3 py-2 text-left">Crew Member</th>
                      <th className="border border-slate-700 px-2 py-2 text-center">Status</th>
                      <th className="border border-slate-700 px-2 py-2 text-center">
                        New Info (N.I.) Read
                      </th>
                      <th className="border border-slate-700 px-2 py-2 text-center">
                        Quarterly Read (&le;14d)
                      </th>
                      <th className="border border-slate-700 px-2 py-2 text-center">7120 Expires</th>
                      <th className="border border-slate-700 px-2 py-2 text-center">1st Semi Cert</th>
                      <th className="border border-slate-700 px-2 py-2 text-center">2992 Expires</th>
                      <th className="border border-slate-700 px-2 py-2 text-center">ALSE Expires</th>
                    </tr>
                  </thead>
                  <tbody>
                    {roster
                      .filter((m) => {
                        const st = readinessMap[m.name];
                        if (airfFilter === 'NOGO') return !st.isGo;
                        if (airfFilter === 'GO') return st.isGo;
                        return true;
                      })
                      .map((m) => {
                        const st = readinessMap[m.name];
                        const isSelf = m.name === activeUser.name;
                        const canEditNi = canApprove || isSelf;

                        return (
                          <tr key={m.id} className={!st.isGo ? 'bg-rose-50/30' : ''}>
                            <td className="border border-slate-300 px-3 py-2">
                              <div className="font-black text-slate-900">
                                {m.name}{' '}
                                {isSelf && (
                                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-indigo-600 text-white">
                                    YOU
                                  </span>
                                )}
                              </div>
                              {!st.isGo && (
                                <div className="text-[10px] font-bold text-rose-700">
                                  {st.reasons.join(' • ')}
                                </div>
                              )}
                            </td>
                            <td className="border border-slate-300 px-2 py-2 text-center">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-black ${
                                  st.isGo
                                    ? 'bg-emerald-600 text-white'
                                    : 'bg-rose-600 text-white'
                                }`}
                              >
                                {st.statusLabel}
                              </span>
                            </td>
                            <td
                              className={`border border-slate-300 px-2 py-2 text-center ${
                                !st.niValid ? 'bg-rose-100' : ''
                              }`}
                            >
                              {canEditNi ? (
                                <div className="flex flex-col items-center gap-1">
                                  <input
                                    type="date"
                                    value={m.niReadDate}
                                    onChange={(e) => handleAcknowledgeNi(m.id, e.target.value)}
                                    className="border border-slate-300 rounded px-1.5 py-0.5 font-mono text-xs bg-white"
                                  />
                                  {!st.niValid && (
                                    <button
                                      onClick={() => handleAcknowledgeNi(m.id, TODAY_DATE)}
                                      className="text-[10px] font-black px-2 py-0.5 rounded bg-emerald-600 text-white"
                                    >
                                      Mark Read Today
                                    </button>
                                  )}
                                </div>
                              ) : (
                                <span className="font-mono font-bold">
                                  {m.niReadDate || 'UNREAD'}
                                </span>
                              )}
                            </td>
                            {[
                              { key: 'qtrReadDate', valid: st.qtrValid },
                              { key: 'exp7120', valid: st.valid7120 },
                              { key: 'semiCertDue', valid: st.validSemi, isText: true },
                              { key: 'exp2992', valid: st.valid2992 },
                              { key: 'expAlse', valid: st.validAlse },
                            ].map((col) => (
                              <td
                                key={col.key}
                                className={`border border-slate-300 px-2 py-2 text-center ${
                                  !col.valid ? 'bg-rose-100' : ''
                                }`}
                              >
                                {canApprove ? (
                                  <input
                                    type={col.isText ? 'text' : 'date'}
                                    value={m[col.key]}
                                    onChange={(e) =>
                                      handleCurrencyChange(m.id, col.key, e.target.value)
                                    }
                                    className="w-28 border border-slate-300 rounded px-1.5 py-0.5 font-mono text-xs bg-white text-center"
                                  />
                                ) : (
                                  <span
                                    className={`font-mono font-bold ${
                                      !col.valid ? 'text-rose-800' : 'text-slate-800'
                                    }`}
                                  >
                                    {m[col.key] || 'MISSING'}
                                  </span>
                                )}
                              </td>
                            ))}
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* =================================================================== */}
        {/* TAB 3: SHELL BUILDER (SCHEDULER ADMIN ONLY)                         */}
        {/* =================================================================== */}
        {activeTab === 'builder' && isSchedulerAdmin && (
          <div className="space-y-6">
            {unscheduledFlexSummary.length > 0 && (
              <div className="bg-indigo-950 text-white rounded-2xl p-5 border border-indigo-800 shadow-md">
                <h3 className="text-base font-black text-indigo-200">
                  Flex Day Demand (Unscheduled Tuesday–Friday Crew Offers)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
                  {unscheduledFlexSummary.map((fd) => (
                    <div
                      key={fd.dateStr}
                      className="bg-indigo-900/70 border border-indigo-700 rounded-xl p-4 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="font-black text-base">{fd.label}</span>
                          <span className="text-xs font-extrabold px-2 py-0.5 rounded-full bg-emerald-400 text-slate-950">
                            {fd.bids.length} Crew Available
                          </span>
                        </div>
                        <div className="mt-2 space-y-1 text-xs">
                          {fd.bids.map((b) => (
                            <div key={b.id} className="text-indigo-100">
                              - <strong>{b.crewName}</strong> ({b.seat}) — Periods{' '}
                              {b.periods.join(', ')}
                            </div>
                          ))}
                        </div>
                      </div>
                      <button
                        onClick={() => handlePromoteFlexDay(fd)}
                        className="w-full py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs"
                      >
                        Promote Day to Active Shell & Import Bids
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <h2 className="text-xl font-black text-slate-900">
                      Operations Schedule Shell Builder
                    </h2>
                    <p className="text-xs text-slate-500">
                      Select dates, lines, airframe types, and periods to publish open slots.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => {
                        if (!sigName) setSigName(activeUser.name);
                        setExportHorizon('1M');
                        setExportStartIdx(monthIdx);
                        setExportModalOpen(true);
                      }}
                      className="px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-black"
                    >
                      Output Calendar for Email / Approval
                    </button>
                    <button
                      onClick={() => {
                        if (!sigName) setSigName(activeUser.name);
                        setExportHorizon('3M');
                        setExportStartIdx(monthIdx);
                        setExportModalOpen(true);
                      }}
                      className="px-3 py-2 rounded-xl bg-indigo-700 text-white text-xs font-black"
                    >
                      Quarterly Calendar (3 Mos)
                    </button>
                    <button
                      onClick={() => handleExportExcel('3M')}
                      className="px-3 py-2 rounded-xl bg-emerald-700 text-white text-xs font-black"
                    >
                      Export Quarterly Excel (.xls)
                    </button>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold">Step 1: Select Dates</span>
                      <div className="inline-flex items-center gap-1 bg-slate-100 rounded-lg p-1 border border-slate-200">
                        <button
                          onClick={() => setMonthIdx((i) => Math.max(0, i - 1))}
                          disabled={monthIdx === 0}
                          className="p-1 disabled:opacity-40"
                        >
                          <Icons.ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-xs font-black px-2">{monthGrid.monthLabel}</span>
                        <button
                          onClick={() =>
                            setMonthIdx((i) => Math.min(ALLOWED_MONTHS.length - 1, i + 1))
                          }
                          disabled={monthIdx === ALLOWED_MONTHS.length - 1}
                          className="p-1 disabled:opacity-40"
                        >
                          <Icons.ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <button
                      onClick={() => setBuilderDates([])}
                      className="text-xs font-bold text-rose-600"
                    >
                      Clear ({builderDates.length})
                    </button>
                  </div>

                  <div className="grid grid-cols-7 gap-1.5 bg-slate-50 p-3 rounded-xl border border-slate-200">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((w) => (
                      <div key={w} className="text-center text-[11px] font-bold text-slate-400">
                        {w}
                      </div>
                    ))}
                    {Array.from({ length: monthGrid.startOffset }).map((_, i) => (
                      <div key={`be-${i}`} />
                    ))}
                    {monthGrid.days.map((d) => {
                      const sel = builderDates.includes(d.dateStr);
                      return (
                        <button
                          key={d.dateStr}
                          onClick={() =>
                            setBuilderDates((prev) =>
                              prev.includes(d.dateStr)
                                ? prev.filter((x) => x !== d.dateStr)
                                : [...prev, d.dateStr].sort()
                            )
                          }
                          className={`py-2 rounded-lg text-xs font-bold border ${
                            sel
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-white text-slate-800 border-slate-200'
                          }`}
                        >
                          {d.day}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="text-sm font-bold mb-2">
                    Step 2: Configure Lines & Airframe Type
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {builderLines.map((line, idx) => (
                      <div
                        key={line.code}
                        className={`p-3 rounded-xl border ${
                          line.enabled
                            ? 'bg-emerald-50/50 border-emerald-400'
                            : 'bg-slate-50 border-slate-200 opacity-60'
                        }`}
                      >
                        <label className="flex items-center gap-2 font-black text-sm cursor-pointer">
                          <input
                            type="checkbox"
                            checked={line.enabled}
                            onChange={(e) =>
                              setBuilderLines((prev) =>
                                prev.map((l, i) =>
                                  i === idx ? { ...l, enabled: e.target.checked } : l
                                )
                              )
                            }
                            className="w-4 h-4 accent-emerald-600"
                          />
                          <span>{line.label}</span>
                        </label>
                        <select
                          disabled={!line.enabled}
                          value={line.airframeType}
                          onChange={(e) =>
                            setBuilderLines((prev) =>
                              prev.map((l, i) =>
                                i === idx ? { ...l, airframeType: e.target.value } : l
                              )
                            )
                          }
                          className="mt-2 w-full text-xs font-bold bg-white border border-slate-300 rounded-lg px-2 py-1.5"
                        >
                          <option value="Type 1">Type 1</option>
                          <option value="Type 2">Type 2</option>
                        </select>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-sm font-bold mb-2">Step 3: Select Periods</div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {PERIOD_BUCKETS.map((pb) => {
                      const active = builderPeriodNums.includes(pb.num);
                      return (
                        <button
                          key={pb.num}
                          onClick={() =>
                            setBuilderPeriodNums((prev) =>
                              prev.includes(pb.num)
                                ? prev.filter((x) => x !== pb.num)
                                : [...prev, pb.num].sort()
                            )
                          }
                          className={`p-3 rounded-xl border text-left ${
                            active
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-white text-slate-700 border-slate-200'
                          }`}
                        >
                          <div className="text-xs font-black">{pb.label}</div>
                          <div className="text-[11px] font-mono opacity-80">{pb.windowTag}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-4 space-y-5">
                <div className="bg-slate-950 text-white rounded-2xl p-6 border border-slate-800 shadow-lg space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-black text-emerald-400">Live Shell Preview</h3>
                    <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-amber-500/20 text-amber-300">
                      Admin Only
                    </span>
                  </div>

                  <div className="space-y-2 text-xs border-t border-slate-800 pt-3">
                    <div className="flex justify-between">
                      <span className="text-slate-400">New Shell Periods:</span>
                      <span className="font-black text-emerald-400">
                        {shellStats.newPeriods} periods ({shellStats.newHours.toFixed(1)} hrs)
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">
                        Current {monthGrid.monthLabel} Scheduled:
                      </span>
                      <span className="font-mono font-bold">
                        {shellStats.existingActive} periods ({shellStats.existingHours.toFixed(1)}{' '}
                        hrs)
                      </span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-slate-800 text-sm">
                      <span className="text-amber-300 font-bold">Projected Month Total:</span>
                      <span className="font-mono font-black text-amber-300">
                        {shellStats.projectedPeriods} periods ({shellStats.projectedHours.toFixed(1)}{' '}
                        hrs)
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={handlePublishShell}
                    className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs shadow-md"
                  >
                    Publish Open Shell to Calendar
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* =================================================================== */}
        {/* TAB 4: APPROVAL & LOCK (APPROVER & SCHEDULER ADMIN)                 */}
        {/* =================================================================== */}
        {activeTab === 'approvals' && canApprove && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
              <h2 className="text-lg font-black text-slate-900">
                Ops Bid Approval, Period Lock & Cancellation Control
              </h2>
              <p className="text-xs text-slate-500">
                Approve individual seats (keeping other seats open), Approve & Lock the entire
                period, or Cancel / Turn Off a period.
              </p>
            </div>

            {periods.map((p) => {
              const pReqs = requests.filter((r) => r.periodId === p.id && r.status === 'PENDING');
              const isLocked = p.status === 'LOCKED';
              const isCancelled = p.status === 'CANCELLED';

              return (
                <div
                  key={p.id}
                  className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm"
                >
                  <div
                    className={`px-5 py-3 flex flex-wrap items-center justify-between gap-2 ${
                      isCancelled
                        ? 'bg-rose-950 text-white'
                        : isLocked
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-50 text-slate-900 border-b border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-xs sm:text-sm font-black">
                      <span className="px-2 py-0.5 rounded bg-emerald-600 text-white font-mono text-xs">
                        {p.date}
                      </span>
                      <span>
                        {p.periodCode} • {p.lineLabel} ({p.airframeCategory}) • {p.periodLabel} (
                        {p.windowTag})
                      </span>
                      {isCancelled && (
                        <span className="px-2 py-0.5 rounded bg-rose-600 text-white text-xs">
                          CANCELLED: {p.cancelReason}
                        </span>
                      )}
                    </div>

                    <div className="flex gap-2">
                      {isCancelled ? (
                        <button
                          onClick={() => handleRestorePeriod(p.id)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 text-xs font-black"
                        >
                          Restore Period
                        </button>
                      ) : (
                        <>
                          <button
                            onClick={() => handleToggleLock(p.id)}
                            className="px-3 py-1.5 rounded-lg bg-amber-400 text-slate-950 text-xs font-black"
                          >
                            {isLocked ? 'Reopen Period' : 'Lock Period'}
                          </button>
                          <button
                            onClick={() => setCancelPeriodId(p.id)}
                            className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold"
                          >
                            Cancel / Turn Off Period
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {!isCancelled && (
                    <div className="p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
                      {SEAT_KEYS.map((seat) => {
                        const assigned = p.assignedCrew[seat];
                        const bids = pReqs.filter((r) => r.seat === seat);
                        return (
                          <div
                            key={seat}
                            className="p-3 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2"
                          >
                            <div className="flex justify-between text-xs font-black">
                              <span>{seat}</span>
                              <span className="text-slate-500">{bids.length} bid(s)</span>
                            </div>
                            {assigned ? (
                              <div className="text-xs font-bold text-emerald-700 bg-emerald-50 p-2 rounded-lg border border-emerald-200 flex items-center justify-between">
                                <span>✓ {assigned}</span>
                                <button
                                  onClick={() => {
                                    const nextPeriods = periods.map((x) =>
                                      x.id === p.id
                                        ? {
                                            ...x,
                                            assignedCrew: { ...x.assignedCrew, [seat]: null },
                                          }
                                        : x
                                    );
                                    setPeriods(nextPeriods);
                                    syncToCloud({ periods: nextPeriods });
                                  }}
                                  className="text-[10px] text-rose-600 underline"
                                >
                                  Clear
                                </button>
                              </div>
                            ) : bids.length === 0 ? (
                              <div className="text-[11px] text-slate-400 italic">Open</div>
                            ) : (
                              bids.map((b) => {
                                const bSt = readinessMap[b.crewName];
                                return (
                                  <div
                                    key={b.id}
                                    className="bg-white p-2 rounded-lg border border-amber-200 text-xs space-y-1.5"
                                  >
                                    <div className="flex items-center justify-between">
                                      <span className="font-black">{b.crewName}</span>
                                      {bSt && (
                                        <span
                                          className={`text-[9px] font-black px-1.5 py-0.2 rounded ${
                                            bSt.isGo
                                              ? 'bg-emerald-600 text-white'
                                              : 'bg-rose-600 text-white'
                                          }`}
                                        >
                                          {bSt.statusLabel}
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-[11px] text-slate-600">"{b.notes}"</div>
                                    <div className="flex flex-col gap-1">
                                      <button
                                        onClick={() => handleApproveBid(b, false)}
                                        className="w-full py-1 rounded bg-emerald-600 text-white text-[11px] font-bold"
                                      >
                                        Approve Seat
                                      </button>
                                      <button
                                        onClick={() => handleApproveBid(b, true)}
                                        className="w-full py-1 rounded bg-slate-900 text-amber-300 text-[11px] font-bold"
                                      >
                                        Approve & Lock Period
                                      </button>
                                    </div>
                                  </div>
                                );
                              })
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* =================================================================== */}
        {/* TAB 5: EXECUTION & LOCAL METRICS                                    */}
        {/* =================================================================== */}
        {activeTab === 'execution' && canApprove && (
          <div className="space-y-6">
            <div className="bg-slate-950 text-white rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-black">
                  Post-Flight Execution & Offline Local Metrics
                </h2>
                <p className="text-xs text-slate-300">
                  Export execution CSV for local records and purge hours from cloud state.
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleDownloadExecutionCsv}
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-black"
                >
                  Export Local CSV & Archive
                </button>
                <button
                  onClick={handlePurgeExecution}
                  className="px-4 py-2 rounded-xl bg-rose-800 text-white text-xs font-bold"
                >
                  Purge Cloud Logs
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white p-4 rounded-2xl border border-slate-200">
                <div className="text-xs font-bold text-slate-500">Scheduled vs. Executed Hours</div>
                <div className="text-2xl font-black mt-1">
                  {execMetrics.execHrs.toFixed(1)} / {execMetrics.schedHrs.toFixed(1)} hrs
                </div>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-slate-200">
                <div className="text-xs font-bold text-slate-500">Executed Periods</div>
                <div className="text-2xl font-black text-emerald-700 mt-1">
                  {execMetrics.execCount} / {periods.length}
                </div>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-slate-200">
                <div className="text-xs font-bold text-slate-500">Cancelled Periods</div>
                <div className="text-2xl font-black text-rose-600 mt-1">
                  {execMetrics.cancelCount}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 overflow-x-auto">
                <h3 className="text-sm font-black mb-3">Period Execution Log</h3>
                <table className="w-full border-collapse border border-slate-200 text-xs">
                  <thead>
                    <tr className="bg-slate-100 font-extrabold">
                      <th className="border border-slate-200 p-2 text-left">Period</th>
                      <th className="border border-slate-200 p-2">State</th>
                      <th className="border border-slate-200 p-2">Exec Hrs</th>
                      <th className="border border-slate-200 p-2">Reason</th>
                    </tr>
                  </thead>
                  <tbody>
                    {periods.map((p) => (
                      <tr key={p.id}>
                        <td className="border border-slate-200 p-2 font-bold">
                          {p.date} • {p.periodCode}
                        </td>
                        <td className="border border-slate-200 p-2 text-center">
                          <select
                            value={p.executionState}
                            onChange={(e) => {
                              const val = e.target.value;
                              const nextPeriods = periods.map((x) =>
                                x.id === p.id
                                  ? {
                                      ...x,
                                      executionState: val,
                                      status: val === 'CANCELLED' ? 'CANCELLED' : x.status,
                                      executedHours: val === 'EXECUTED' ? 2.0 : 0,
                                    }
                                  : x
                              );
                              setPeriods(nextPeriods);
                              syncToCloud({ periods: nextPeriods });
                            }}
                            className="border border-slate-300 rounded px-2 py-1 text-xs font-bold"
                          >
                            <option value="SCHEDULED">Scheduled</option>
                            <option value="EXECUTED">Executed</option>
                            <option value="CANCELLED">Cancelled</option>
                          </select>
                        </td>
                        <td className="border border-slate-200 p-2 text-center">
                          <input
                            type="number"
                            step="0.1"
                            disabled={p.executionState !== 'EXECUTED'}
                            value={p.executedHours}
                            onChange={(e) => {
                              const nextPeriods = periods.map((x) =>
                                x.id === p.id
                                  ? { ...x, executedHours: parseFloat(e.target.value) || 0 }
                                  : x
                              );
                              setPeriods(nextPeriods);
                              syncToCloud({ periods: nextPeriods });
                            }}
                            className="w-16 border border-slate-300 rounded px-1.5 py-1 text-center font-mono"
                          />
                        </td>
                        <td className="border border-slate-200 p-2 text-center">
                          {p.cancelReason || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5">
                <h3 className="text-sm font-black mb-3">Individual Crew Totals</h3>
                <table className="w-full border-collapse border border-slate-200 text-xs">
                  <thead>
                    <tr className="bg-slate-100 font-extrabold">
                      <th className="border border-slate-200 p-2 text-left">Crew</th>
                      <th className="border border-slate-200 p-2">Periods</th>
                      <th className="border border-slate-200 p-2">Hours</th>
                    </tr>
                  </thead>
                  <tbody>
                    {execMetrics.crewList.map((c) => (
                      <tr key={c.name}>
                        <td className="border border-slate-200 p-2 font-bold">{c.name}</td>
                        <td className="border border-slate-200 p-2 text-center font-bold">
                          {c.periods}
                        </td>
                        <td className="border border-slate-200 p-2 text-center font-mono">
                          {c.hours.toFixed(1)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* =================================================================== */}
        {/* TAB 6: ROSTER & ROLES (SCHEDULER ADMIN ONLY)                        */}
        {/* =================================================================== */}
        {activeTab === 'roster' && isSchedulerAdmin && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm h-fit">
              <h2 className="text-lg font-black mb-2">Add Crew Member</h2>
              <form onSubmit={handleAddRoster} className="space-y-3 text-xs">
                <div>
                  <label className="font-bold block mb-1">
                    Sanitized Name (Last Name, First Initial)
                  </label>
                  <input
                    type="text"
                    value={newCrewName}
                    onChange={(e) => setNewCrewName(e.target.value)}
                    placeholder="e.g., Smith, J"
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">Access Tier</label>
                  <select
                    value={newCrewRole}
                    onChange={(e) => setNewCrewRole(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm font-bold"
                  >
                    <option value="Crew">Crew</option>
                    <option value="Approver">Approver</option>
                    <option value="Scheduler Admin">Scheduler Admin</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-black text-xs"
                >
                  Add to Roster
                </button>
              </form>
            </div>

            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <h3 className="text-base font-black mb-3">Active Roster ({roster.length})</h3>
              <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl max-h-[480px] overflow-y-auto">
                {roster.map((m) => (
                  <div key={m.id} className="px-4 py-2.5 flex items-center justify-between text-xs">
                    <span className="font-black">{m.name}</span>
                    <div className="flex items-center gap-2">
                      <select
                        value={m.roleTier}
                        onChange={(e) => {
                          const nextRoster = roster.map((x) =>
                            x.id === m.id ? { ...x, roleTier: e.target.value } : x
                          );
                          setRoster(nextRoster);
                          syncToCloud({ roster: nextRoster });
                          notify(`Updated ${m.name} role to ${e.target.value}.`);
                        }}
                        className="border border-slate-300 rounded-lg px-2 py-1 font-bold"
                      >
                        <option value="Crew">Crew</option>
                        <option value="Approver">Approver</option>
                        <option value="Scheduler Admin">Scheduler Admin</option>
                      </select>
                      {m.name !== activeUser.name && (
                        <button
                          onClick={() => {
                            const nextRoster = roster.filter((x) => x.id !== m.id);
                            setRoster(nextRoster);
                            syncToCloud({ roster: nextRoster });
                            notify(`Removed ${m.name} from roster.`);
                          }}
                          className="text-rose-600 font-bold px-2"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* ===================================================================== */}
      {/* MODAL 1: SCHEDULED PERIOD SEAT BID                                    */}
      {/* ===================================================================== */}
      {selectedPeriod && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4 no-print">
          <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden">
            <div className="bg-slate-950 text-white px-5 py-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-black">
                  {selectedPeriod.date} • {selectedPeriod.periodCode} ({selectedPeriod.lineLabel})
                </h3>
                <p className="text-xs text-slate-300">
                  {selectedPeriod.periodLabel} ({selectedPeriod.windowTag}) •{' '}
                  {selectedPeriod.airframeCategory} • Status: {selectedPeriod.status}
                </p>
              </div>
              <button
                onClick={() => setSelectedPeriodId(null)}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-300"
              >
                <Icons.X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
              <div className="space-y-2">
                {SEAT_KEYS.map((seat) => {
                  const assigned = selectedPeriod.assignedCrew[seat];
                  const pending = requests.filter(
                    (r) =>
                      r.periodId === selectedPeriod.id &&
                      r.seat === seat &&
                      r.status === 'PENDING'
                  );
                  return (
                    <div
                      key={seat}
                      className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-xs"
                    >
                      <div className="flex justify-between font-black">
                        <span>{seat}</span>
                        <span className="text-emerald-700">
                          {assigned ? `Assigned: ${assigned}` : 'Open Seat'}
                        </span>
                      </div>
                      {pending.map((b) => (
                        <div
                          key={b.id}
                          className="mt-1.5 flex items-center justify-between bg-white px-2.5 py-1.5 rounded border border-amber-200"
                        >
                          <span>
                            <strong>{b.crewName}</strong>: "{b.notes}"
                          </span>
                          {b.crewName === activeUser.name && (
                            <button
                              onClick={() => handleWithdrawBid(b.id)}
                              className="text-rose-600 font-bold"
                            >
                              Withdraw
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>

              {selectedPeriod.status === 'OPEN' && (
                <form
                  onSubmit={handleSubmitBid}
                  className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 space-y-3 text-xs"
                >
                  <div className="font-black text-emerald-950">
                    Submit Seat Bid as {activeUser.name} ({activeReadiness?.statusLabel})
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <select
                      value={bidSeat}
                      onChange={(e) => setBidSeat(e.target.value)}
                      className="bg-white border border-slate-300 rounded-lg px-2.5 py-2 font-bold"
                    >
                      {SEAT_KEYS.map((s) => (
                        <option key={s} value={s} disabled={Boolean(selectedPeriod.assignedCrew[s])}>
                          {s}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={bidNotes}
                      onChange={(e) => setBidNotes(e.target.value)}
                      placeholder="Availability note (No CUI)"
                      className="sm:col-span-2 bg-white border border-slate-300 rounded-lg px-2.5 py-2"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-black"
                  >
                    Submit Bid (Period Stays OPEN)
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 2: UNSCHEDULED TUE-FRI FLEX AVAILABILITY                        */}
      {/* ===================================================================== */}
      {selectedFlexDate && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4 no-print">
          <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden">
            <div className="bg-indigo-950 text-white px-5 py-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-black">
                  Unscheduled Flex Availability — {selectedFlexDate}
                </h3>
                <p className="text-xs text-indigo-200">
                  Offer availability on unscheduled Tuesday–Friday dates.
                </p>
              </div>
              <button
                onClick={() => setSelectedFlexDate(null)}
                className="p-1.5 rounded-lg bg-indigo-900 text-indigo-200"
              >
                <Icons.X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {(flexByDate[selectedFlexDate] || []).map((fb) => (
                <div
                  key={fb.id}
                  className="p-2.5 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-between text-xs"
                >
                  <span>
                    <strong>{fb.crewName}</strong> ({fb.seat}) — Periods{' '}
                    {fb.periods.join(', ')} • "{fb.notes}"
                  </span>
                  {fb.crewName === activeUser.name && (
                    <button
                      onClick={() => handleWithdrawFlex(fb.id)}
                      className="text-rose-600 font-bold"
                    >
                      Withdraw
                    </button>
                  )}
                </div>
              ))}

              <form onSubmit={handleSaveFlexBid} className="space-y-3 text-xs">
                <div className="font-bold">Select Available Periods (1–4):</div>
                <div className="grid grid-cols-4 gap-2">
                  {PERIOD_BUCKETS.map((pb) => {
                    const checked = flexPeriods.includes(pb.num);
                    return (
                      <button
                        type="button"
                        key={pb.num}
                        onClick={() =>
                          setFlexPeriods((prev) =>
                            prev.includes(pb.num)
                              ? prev.filter((x) => x !== pb.num)
                              : [...prev, pb.num].sort()
                          )
                        }
                        className={`py-2 rounded-lg border font-bold ${
                          checked
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-white text-slate-700 border-slate-300'
                        }`}
                      >
                        P{pb.num} ({pb.windowTag})
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <select
                    value={flexSeat}
                    onChange={(e) => setFlexSeat(e.target.value)}
                    className="border border-slate-300 rounded-lg px-2.5 py-2 font-bold"
                  >
                    {SEAT_KEYS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={flexNotes}
                    onChange={(e) => setFlexNotes(e.target.value)}
                    placeholder="Availability note"
                    className="sm:col-span-2 border border-slate-300 rounded-lg px-2.5 py-2"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-indigo-600 text-white font-black"
                >
                  Save Flex Availability Offer
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 3: CANCEL / TURN OFF PERIOD                                     */}
      {/* ===================================================================== */}
      {cancelPeriodId && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4 no-print">
          <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 p-5 space-y-4">
            <h3 className="text-base font-black text-rose-700">Cancel / Turn Off Period</h3>
            <form onSubmit={handleConfirmCancel} className="space-y-3 text-xs">
              <select
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm font-bold"
              >
                <option value="Weather">Weather</option>
                <option value="Maintenance">Maintenance</option>
                <option value="Crew Availability">Crew Availability</option>
                <option value="Schedule Change">Schedule Change</option>
                <option value="Other">Other</option>
              </select>
              {cancelReason === 'Other' && (
                <input
                  type="text"
                  value={cancelCustom}
                  onChange={(e) => setCancelCustom(e.target.value)}
                  placeholder="Enter generic reason"
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                />
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setCancelPeriodId(null)}
                  className="flex-1 py-2 rounded-xl border border-slate-300 font-bold"
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-rose-600 text-white font-black"
                >
                  Confirm Turn Off
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 4: OUTPUT CALENDAR FOR EMAIL / QUARTERLY APPROVAL & EXCEL       */}
      {/* ===================================================================== */}
      {exportModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-3 overflow-y-auto print:static print:bg-white print:p-0 print:block">
          <div className="bg-white rounded-2xl max-w-5xl w-full border border-slate-300 shadow-2xl overflow-hidden my-auto print:shadow-none print:border-none print:max-w-none">
            <div className="bg-slate-950 text-white px-5 py-3.5 space-y-3 no-print">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-black">
                  {exportHorizon === '3M'
                    ? '3-Month Quarterly Calendar & Command Approval Sheet'
                    : 'Monthly Flying Calendar & Command Approval Sheet'}
                </h3>
                <div className="flex flex-wrap gap-2 text-xs">
                  <button
                    onClick={() => handleExportExcel()}
                    className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 font-black"
                  >
                    Export to Excel (.xls)
                  </button>
                  <button
                    onClick={async () => {
                      await navigator.clipboard.writeText(buildEmailSummary());
                      notify('Copied email summary to clipboard.');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 font-black"
                  >
                    Copy Email Summary
                  </button>
                  <button
                    onClick={() =>
                      window.open(
                        `mailto:?subject=${encodeURIComponent(
                          `Flight Schedule Calendar (${exportBundle.rangeLabel})`
                        )}&body=${encodeURIComponent(buildEmailSummary())}`,
                        '_blank'
                      )
                    }
                    className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 font-black"
                  >
                    Open in Email Client
                  </button>
                  <button
                    onClick={() => window.print()}
                    className="px-3 py-1.5 rounded-lg bg-amber-400 text-slate-950 font-black"
                  >
                    Print / Save PDF
                  </button>
                  <button
                    onClick={() => setExportModalOpen(false)}
                    className="p-1.5 rounded-lg bg-slate-800 text-slate-300"
                  >
                    <Icons.X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800 text-xs">
                <div className="flex gap-1 bg-slate-900 p-1 rounded-lg">
                  <button
                    onClick={() => setExportHorizon('1M')}
                    className={`px-3 py-1 rounded font-bold ${
                      exportHorizon === '1M' ? 'bg-emerald-600 text-white' : 'text-slate-300'
                    }`}
                  >
                    1-Month View
                  </button>
                  <button
                    onClick={() => setExportHorizon('3M')}
                    className={`px-3 py-1 rounded font-bold ${
                      exportHorizon === '3M' ? 'bg-indigo-600 text-white' : 'text-slate-300'
                    }`}
                  >
                    3-Month Quarterly View
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => {
                      setExportHorizon('3M');
                      setExportStartIdx(0);
                    }}
                    className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 font-bold"
                  >
                    Q1 (Oct–Dec 26)
                  </button>
                  <button
                    onClick={() => {
                      setExportHorizon('3M');
                      setExportStartIdx(3);
                    }}
                    className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 font-bold"
                  >
                    Q2 (Jan–Mar 27)
                  </button>
                </div>
              </div>
            </div>

            <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto print:max-h-none print:overflow-visible">
              <div className="border-b-2 border-slate-900 pb-3 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div>
                  <div className="text-[11px] font-mono font-bold uppercase text-slate-500">
                    OPSEC-SANITIZED FLIGHT SCHEDULE SHELL
                  </div>
                  <h2 className="text-2xl font-black text-slate-950">{exportBundle.rangeLabel}</h2>
                </div>
                <div className="bg-slate-950 text-white px-4 py-2.5 rounded-xl print:bg-slate-100 print:text-slate-950 print:border-2 print:border-slate-900">
                  <div className="text-[10px] font-mono uppercase">
                    Total Flight Hours Scheduled
                  </div>
                  <div className="text-xl font-black text-emerald-400 print:text-slate-950">
                    {exportBundle.totalHours.toFixed(1)} hrs ({exportBundle.totalPeriods} Periods)
                  </div>
                </div>
              </div>

              <div className="bg-amber-50 border-2 border-amber-400 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-black uppercase text-slate-950 print:border-slate-900">
                All ground runs and MOCs are IMAA&apos;d during AASF operation hours.
              </div>

              {exportBundle.months.map((m) => (
                <div
                  key={m.prefix}
                  className="border-2 border-slate-900 rounded-xl overflow-hidden break-inside-avoid"
                >
                  <div className="bg-slate-900 text-white px-4 py-2 flex justify-between text-xs font-black print:bg-slate-200 print:text-slate-950">
                    <span>{m.grid.monthLabel.toUpperCase()}</span>
                    <span>
                      {m.periodsCount} Periods • {m.hours.toFixed(1)} hrs
                    </span>
                  </div>
                  <div className="grid grid-cols-7 bg-slate-100 text-[11px] font-extrabold text-center py-1 border-b border-slate-900">
                    <div>Sun</div>
                    <div>Mon</div>
                    <div>Tue</div>
                    <div>Wed</div>
                    <div>Thu</div>
                    <div>Fri</div>
                    <div>Sat</div>
                  </div>
                  <div className="grid grid-cols-7 divide-x divide-y divide-slate-300">
                    {Array.from({ length: m.grid.startOffset }).map((_, i) => (
                      <div key={`e-${m.prefix}-${i}`} className="bg-slate-50 min-h-[82px]" />
                    ))}
                    {m.grid.days.map((d) => {
                      const pList = (periodsByDate[d.dateStr] || []).filter(
                        (p) => p.status !== 'CANCELLED'
                      );
                      return (
                        <div
                          key={d.dateStr}
                          className={`min-h-[84px] p-1.5 text-[10px] ${
                            pList.length ? 'bg-emerald-50/40' : 'bg-white'
                          }`}
                        >
                          <div className="flex justify-between font-black">
                            <span>{d.day}</span>
                            {pList.length > 0 && (
                              <span className="text-emerald-800">{pList.length * 2}h</span>
                            )}
                          </div>
                          {pList.map((p) => (
                            <div
                              key={p.id}
                              className="mt-0.5 px-1 py-0.2 bg-white border border-slate-300 rounded font-bold truncate"
                            >
                              {p.lineLabel} ({p.airframeCategory}) P{p.periodNum}
                            </div>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}

              <div className="border-2 border-slate-900 rounded-xl p-4 space-y-3 break-inside-avoid">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 no-print text-xs">
                  <input
                    type="text"
                    value={sigName}
                    onChange={(e) => setSigName(e.target.value)}
                    placeholder="Approving Signature (Last, First Initial)"
                    className="border border-slate-300 rounded-lg px-2.5 py-1.5 font-bold"
                  />
                  <input
                    type="text"
                    value={sigTitle}
                    onChange={(e) => setSigTitle(e.target.value)}
                    placeholder="Title / Position"
                    className="border border-slate-300 rounded-lg px-2.5 py-1.5 font-bold"
                  />
                  <input
                    type="date"
                    value={sigDate}
                    onChange={(e) => setSigDate(e.target.value)}
                    className="border border-slate-300 rounded-lg px-2.5 py-1.5 font-mono"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 pt-2">
                  <div className="sm:col-span-6">
                    <div className="h-7 border-b-2 border-slate-900 font-mono text-sm font-bold">
                      {sigName ? `/s/ ${sigName}` : ''}
                    </div>
                    <div className="text-[10px] font-bold uppercase text-slate-600 mt-1">
                      Approving Signature
                    </div>
                  </div>
                  <div className="sm:col-span-4">
                    <div className="h-7 border-b-2 border-slate-900 text-xs font-bold">
                      {sigTitle}
                    </div>
                    <div className="text-[10px] font-bold uppercase text-slate-600 mt-1">
                      Title / Position
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <div className="h-7 border-b-2 border-slate-900 font-mono text-xs font-bold">
                      {sigDate}
                    </div>
                    <div className="text-[10px] font-bold uppercase text-slate-600 mt-1">Date</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
