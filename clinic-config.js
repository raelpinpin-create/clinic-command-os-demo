/* ==========================================================================
   Clinic Command OS v3 — US MedSpa Configuration & Operational Seed Data
   USD-Only · Zero-Payment SMS Reservation Lock · Zero-Spoiler Data Schema
   ========================================================================== */

(function (global) {
  'use strict';

  var TIME_SLOTS = ['9:30 AM', '11:00 AM', '1:30 PM', '3:00 PM', '4:30 PM', '6:00 PM'];

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function buildRollingDates() {
    var base = new Date();
    var weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var dates = [];

    for (var i = 0; i < 5; i++) {
      var d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
      var isoDate = d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
      var wd = weekdays[d.getDay()];
      var mo = months[d.getMonth()];
      var day = d.getDate();
      var id = i === 0 ? 'Today' : (i === 1 ? 'Tomorrow' : wd + ' ' + mo + ' ' + day);
      var short = i === 0 ? 'Today' : (i === 1 ? 'Tomorrow' : wd + ' ' + day);
      var label = (i === 0 ? 'Today · ' : (i === 1 ? 'Tomorrow · ' : '')) + wd + ', ' + mo + ' ' + day;
      dates.push({
        id: id,
        short: short,
        label: label,
        weekday: wd,
        monthDay: mo + ' ' + day,
        isoDate: isoDate,
        offsetDays: i
      });
    }
    return dates;
  }

  var DEFAULT_PROVIDERS = [
    {
      id: 'prov-1',
      name: 'Dr. Elena Vance, MD',
      initials: 'EV',
      avatarCls: 'av-sage',
      resource: 'Pico Laser Rm 1',
      role: 'Medical Director'
    },
    {
      id: 'prov-2',
      name: 'Claire Dizon, RN',
      initials: 'CD',
      avatarCls: 'av-slate',
      resource: 'Hydra Suite 2',
      role: 'Aesthetic RN'
    },
    {
      id: 'prov-3',
      name: 'Dr. Marco Reyes, MD',
      initials: 'MR',
      avatarCls: 'av-sand',
      resource: 'Injectables Rm 3',
      role: 'Dermatologist'
    }
  ];

  var DEFAULT_TREATMENTS = [
    {
      id: 'pico-laser',
      name: 'Pico Laser Brightening',
      duration: '45m',
      durationMin: 45,
      prepMin: 15,
      priceUsd: 265,
      providerId: 'prov-1',
      blurb: 'Pigmentation, melasma & tone clarity.',
      readinessChecks: [
        { id: 'no-retinoid', label: 'No active retinoids or strong exfoliants in the past 48h', safetyFlag: false },
        { id: 'no-contraindication', label: 'Not pregnant, breastfeeding, or on oral isotretinoin', safetyFlag: true },
        { id: 'early-prep', label: 'Can arrive 10 min early for topical numbing if preferred', safetyFlag: false }
      ]
    },
    {
      id: 'hydrafacial',
      name: 'Signature Hydrafacial',
      duration: '60m',
      durationMin: 60,
      prepMin: 10,
      priceUsd: 195,
      providerId: 'prov-2',
      blurb: 'Deep vortex extraction & peptide infusion.',
      readinessChecks: [
        { id: 'no-peel', label: 'No chemical peel or waxing in the treated area within 7 days', safetyFlag: false },
        { id: 'no-flare', label: 'No active skin infection, open lesions, or cold sore flare', safetyFlag: true }
      ]
    },
    {
      id: 'botox-balance',
      name: 'Botox & Facial Balancing',
      duration: '45m',
      durationMin: 45,
      prepMin: 10,
      priceUsd: 420,
      providerId: 'prov-3',
      blurb: 'Personalized MD assessment & dosing.',
      readinessChecks: [
        { id: 'no-nsaid', label: 'Aware to avoid alcohol/NSAIDs 24h prior to reduce bruising', safetyFlag: false },
        { id: 'no-contraindication', label: 'Not pregnant, breastfeeding, or recently vaccinated (<48h)', safetyFlag: true }
      ]
    },
    {
      id: 'peptide-iv',
      name: 'Collagen & Peptide IV Booster',
      duration: '40m',
      durationMin: 40,
      prepMin: 10,
      priceUsd: 180,
      providerId: 'prov-2',
      blurb: 'Cellular hydration & radiance peptide protocol.',
      readinessChecks: [
        { id: 'hydrated', label: 'Will hydrate well and eat a light meal prior to arrival', safetyFlag: false },
        { id: 'no-renal', label: 'No known severe kidney or cardiac fluid-restriction history', safetyFlag: true }
      ]
    },
    {
      id: 'acne-consult',
      name: 'Acne & Skin Barrier Consult',
      duration: '30m',
      durationMin: 30,
      prepMin: 5,
      priceUsd: 95,
      providerId: 'prov-3',
      blurb: 'MD evaluation + customized treatment roadmap.',
      readinessChecks: [
        { id: 'routine-list', label: 'Will bring list of current cleansers and active serums', safetyFlag: false },
        { id: 'photo-ok', label: 'Comfortable with baseline clinical check-in photos at suite', safetyFlag: false }
      ]
    }
  ];

  function createInitialClinicState() {
    var dates = buildRollingDates();
    var todayLabel = dates[0].monthDay;
    var tomorrowLabel = dates[1].monthDay;

    var patients = [
      {
        id: 'pt-1',
        name: 'Lauren Bennett',
        phone: '+1 (512) 555-0148',
        email: 'lauren.bennett@example.com',
        preferredChannel: 'SMS',
        avatarCls: 'av-sage',
        tags: ['VIP', 'Package'],
        baseLtvUsd: 2185,
        consent: true,
        consentTimestamp: '2026-10-12 09:14 CST',
        consentSource: 'Booking Portal',
        smsOptIn: true,
        recallDue: false,
        lastVisitDaysAgo: 18,
        recallIntervalDays: 45,
        recommendedServiceId: 'pico-laser',
        recallStatus: 'none',
        pkg: { name: 'Pico Laser 6-Session Pack', total: 6, used: 3, expires: 'Jun 2027' },
        attendance: { completed: 6, lateCancels: 0, noShows: 0 }
      },
      {
        id: 'pt-2',
        name: 'Hannah Brooks',
        phone: '+1 (512) 555-0192',
        email: 'hannah.brooks@example.com',
        preferredChannel: 'IG DM',
        avatarCls: 'av-slate',
        tags: ['Returning'],
        baseLtvUsd: 985,
        consent: true,
        consentTimestamp: '2026-11-02 14:22 CST',
        consentSource: 'SMS Opt-In Link',
        smsOptIn: true,
        recallDue: true,
        lastVisitDaysAgo: 44,
        recallIntervalDays: 35,
        recommendedServiceId: 'hydrafacial',
        recallStatus: 'due',
        pkg: { name: 'Hydrafacial Glow 4-Pack', total: 4, used: 2, expires: 'May 2027' },
        attendance: { completed: 3, lateCancels: 1, noShows: 0 }
      },
      {
        id: 'pt-3',
        name: 'Marcus Chen',
        phone: '+1 (512) 555-0199',
        email: 'marcus.chen@example.com',
        preferredChannel: 'SMS',
        avatarCls: 'av-stone',
        tags: ['VIP'],
        baseLtvUsd: 1420,
        consent: true,
        consentTimestamp: '2026-09-28 16:05 CST',
        consentSource: 'Front Desk Tablet',
        smsOptIn: true,
        recallDue: false,
        lastVisitDaysAgo: 21,
        recallIntervalDays: 60,
        recommendedServiceId: 'botox-balance',
        recallStatus: 'none',
        pkg: null,
        attendance: { completed: 4, lateCancels: 0, noShows: 0 }
      },
      {
        id: 'pt-4',
        name: 'Chloe Morales',
        phone: '+1 (512) 555-0119',
        email: 'chloe.morales@example.com',
        preferredChannel: 'IG DM',
        avatarCls: 'av-sand',
        tags: ['New Lead'],
        baseLtvUsd: 0,
        consent: true,
        consentTimestamp: '2026-12-24 10:33 CST',
        consentSource: 'IG DM Intake Notice',
        smsOptIn: true,
        recallDue: false,
        lastVisitDaysAgo: null,
        recallIntervalDays: 45,
        recommendedServiceId: 'acne-consult',
        recallStatus: 'none',
        pkg: null,
        attendance: { completed: 0, lateCancels: 0, noShows: 0 }
      },
      {
        id: 'pt-5',
        name: 'Natalie Rivera',
        phone: '+1 (512) 555-0162',
        email: 'natalie.rivera@example.com',
        preferredChannel: 'SMS',
        avatarCls: 'av-moss',
        tags: ['VIP', 'Package', 'Referrer'],
        baseLtvUsd: 2940,
        consent: true,
        consentTimestamp: '2026-08-19 11:40 CST',
        consentSource: 'Booking Portal',
        smsOptIn: true,
        recallDue: true,
        lastVisitDaysAgo: 52,
        recallIntervalDays: 40,
        recommendedServiceId: 'peptide-iv',
        recallStatus: 'due',
        pkg: { name: 'Collagen & Peptide 6-Pack', total: 6, used: 4, expires: 'Aug 2027' },
        attendance: { completed: 8, lateCancels: 0, noShows: 0 }
      }
    ];

    // Zero-Spoiler separated staff operational notes (strictly non-PHI scheduling preferences)
    var internalNotes = {
      'pt-1': {
        text: 'Prefers 15 min lobby check-in buffer before suite call. Morning or midday slots preferred.',
        updatedBy: 'Dr. Elena Vance, MD',
        updatedAt: todayLabel
      },
      'pt-2': {
        text: 'Had 1 late reschedule last month — automated 24h SMS confirmation enabled. Prefers afternoon slots.',
        updatedBy: 'Maya Brooks',
        updatedAt: todayLabel
      },
      'pt-3': {
        text: 'Books strictly after 1:30 PM due to office schedule. Prefers text updates over calls.',
        updatedBy: 'Maya Brooks',
        updatedAt: 'Nov 29'
      },
      'pt-4': {
        text: 'New Instagram inquiry — routed to RN pre-screen before booking laser suite. Follow up via DM.',
        updatedBy: 'AI Concierge',
        updatedAt: todayLabel
      },
      'pt-5': {
        text: 'Top referrer (referred 2 new VIP clients in Q4). Always offer priority waitlist slots.',
        updatedBy: 'Dr. Elena Vance, MD',
        updatedAt: 'Dec 10'
      }
    };

    var bookings = [
      {
        id: 'bk-1041',
        code: 'LUM-1041',
        patientId: 'pt-1',
        serviceId: 'pico-laser',
        providerId: 'prov-1',
        date: 'Today',
        timeSlot: '11:00 AM',
        status: 'Confirmed',
        source: 'AI Desk',
        otpVerified: true,
        otpRef: 'OTP-4812',
        confirmStage: 'sms_confirmed',
        holdExpiresMin: null,
        intakeDone: true,
        consentDone: true,
        policyAck: true,
        nudgeCount: 1,
        lastNudgeAt: 'Yesterday 11:00 AM',
        gcalEventId: 'gcal_9f2a881c',
        sheetRow: 1041,
        idempotencyKey: 'idem_lum_1041',
        traceId: 'tr_9f2a88',
        afterHours: true,
        waitlistBackfilled: false
      },
      {
        id: 'bk-1042',
        code: 'LUM-1042',
        patientId: 'pt-3',
        serviceId: 'botox-balance',
        providerId: 'prov-3',
        date: 'Today',
        timeSlot: '1:30 PM',
        status: 'Checked In',
        source: 'Portal',
        otpVerified: true,
        otpRef: 'OTP-5190',
        confirmStage: 'sms_confirmed',
        holdExpiresMin: null,
        intakeDone: true,
        consentDone: true,
        policyAck: true,
        nudgeCount: 1,
        lastNudgeAt: 'Yesterday 1:30 PM',
        gcalEventId: 'gcal_7c1d402b',
        sheetRow: 1042,
        idempotencyKey: 'idem_lum_1042',
        traceId: 'tr_7c1d40',
        afterHours: false,
        waitlistBackfilled: false
      },
      {
        id: 'bk-1043',
        code: 'LUM-1043',
        patientId: 'pt-2',
        serviceId: 'hydrafacial',
        providerId: 'prov-2',
        date: 'Today',
        timeSlot: '3:00 PM',
        status: 'Pending',
        source: 'AI Desk',
        otpVerified: true,
        otpRef: 'OTP-6024',
        confirmStage: 'soft_hold',
        holdExpiresMin: 102,
        intakeDone: false,
        consentDone: true,
        policyAck: true,
        nudgeCount: 1,
        lastNudgeAt: '10:15 AM',
        gcalEventId: 'gcal_4a8b119d',
        sheetRow: 1043,
        idempotencyKey: 'idem_lum_1043',
        traceId: 'tr_4a8b11',
        afterHours: true,
        waitlistBackfilled: false
      },
      {
        id: 'bk-1044',
        code: 'LUM-1044',
        patientId: 'pt-5',
        serviceId: 'peptide-iv',
        providerId: 'prov-2',
        date: 'Tomorrow',
        timeSlot: '11:00 AM',
        status: 'Confirmed',
        source: 'Waitlist',
        otpVerified: true,
        otpRef: 'OTP-7741',
        confirmStage: 'sms_sent',
        holdExpiresMin: null,
        intakeDone: true,
        consentDone: true,
        policyAck: true,
        nudgeCount: 1,
        lastNudgeAt: '10:40 AM',
        gcalEventId: 'gcal_2e5f901a',
        sheetRow: 1044,
        idempotencyKey: 'idem_lum_1044',
        traceId: 'tr_2e5f90',
        afterHours: false,
        waitlistBackfilled: true
      }
    ];

    var idempotencyKeys = {};
    bookings.forEach(function (b) {
      idempotencyKeys[b.idempotencyKey] = b.code;
    });

    var waitlist = [
      {
        id: 'wl-1',
        patientId: 'pt-5',
        serviceId: 'pico-laser',
        preferredWindow: 'Today 11 AM – 4 PM',
        channel: 'SMS',
        waitingSince: '2h ago',
        priorityNote: 'VIP Referrer'
      },
      {
        id: 'wl-2',
        patientId: 'pt-2',
        serviceId: 'hydrafacial',
        preferredWindow: 'Today Any Afternoon',
        channel: 'IG DM',
        waitingSince: '5h ago',
        priorityNote: 'Package Holder'
      },
      {
        id: 'wl-3',
        patientId: 'pt-3',
        serviceId: 'acne-consult',
        preferredWindow: 'Tomorrow PM',
        channel: 'SMS',
        waitingSince: '1d ago',
        priorityNote: 'Afternoon Only'
      }
    ];

    var threads = [
      {
        id: 'th-1',
        patientId: 'pt-2',
        channel: 'Instagram DM',
        channelCode: 'IG',
        mode: 'ai',
        escalated: false,
        escalationReasons: [],
        assignedClinician: null,
        waitMinutes: 2,
        unread: 1,
        updated: '2m ago',
        messages: [
          {
            id: 'm-1',
            role: 'inbound',
            time: '10:41 AM',
            text: 'Hi! How much is Pico Laser Brightening and do you have 3:00 PM open tomorrow?'
          },
          {
            id: 'm-2',
            role: 'outbound-ai',
            time: '10:41 AM',
            meta: 'AI Concierge · Checked Pico Laser Rm 1 in 0.5s',
            text: 'Hi Hannah! Pico Laser Brightening is $265 (45m) and Tomorrow at 3:00 PM is open with Dr. Elena Vance, MD. Pay in-clinic after your visit — tap below to lock your slot via 1-tap SMS confirmation.',
            bookingCard: {
              serviceId: 'pico-laser',
              providerId: 'prov-1',
              date: 'Tomorrow',
              timeSlot: '3:00 PM',
              confirmedCode: null
            }
          }
        ]
      },
      {
        id: 'th-2',
        patientId: 'pt-4',
        channel: 'Instagram DM',
        channelCode: 'IG',
        mode: 'human',
        escalated: true,
        escalationReasons: ['pregnant', 'isotretinoin'],
        assignedClinician: 'Claire Dizon, RN',
        waitMinutes: 9,
        unread: 1,
        updated: '9m ago',
        messages: [
          {
            id: 'm-3',
            role: 'inbound',
            time: '10:34 AM',
            text: 'Is Pico Laser safe if I am pregnant or currently on isotretinoin?'
          },
          {
            id: 'm-4',
            role: 'outbound-ai',
            time: '10:34 AM',
            meta: 'Clinical Safety Guardrail · AI Auto-Paused',
            text: 'Thank you for letting us know, Chloe. Because this involves clinical safety and eligibility, I have paused automated replies and routed your message straight to Claire Dizon, RN for personal review.'
          },
          {
            id: 'm-4n',
            role: 'internal-note',
            time: '10:36 AM',
            meta: 'Maya Brooks · Staff Only (Hidden from Patient)',
            text: '@Claire RN — holding laser room booking until you confirm timeline & clearance.'
          }
        ]
      },
      {
        id: 'th-3',
        patientId: 'pt-1',
        channel: 'SMS',
        channelCode: 'SM',
        mode: 'ai',
        escalated: false,
        escalationReasons: [],
        assignedClinician: null,
        waitMinutes: 0,
        unread: 0,
        updated: '1h ago',
        messages: [
          {
            id: 'm-5',
            role: 'inbound',
            time: '11:24 PM (After-Hours)',
            text: '1 — confirming my 11am Pico Laser today! Anything I should prep beforehand?'
          },
          {
            id: 'm-6',
            role: 'outbound-ai',
            time: '11:24 PM (After-Hours)',
            meta: 'AI Concierge · 1-Tap SMS Lock Verified & Prep Sent',
            text: 'All confirmed, Lauren! Your 11:00 AM slot in Pico Laser Rm 1 with Dr. Elena Vance, MD is locked (payable in-clinic after your visit). Please skip active retinoids tonight and arrive 10 min early for numbing prep.'
          }
        ]
      },
      {
        id: 'th-4',
        patientId: 'pt-3',
        channel: 'Missed Call → SMS',
        channelCode: 'MC',
        mode: 'ai',
        escalated: false,
        escalationReasons: [],
        assignedClinician: null,
        waitMinutes: 4,
        unread: 1,
        updated: '4m ago',
        messages: [
          {
            id: 'm-7',
            role: 'outbound-ai',
            time: '10:48 AM · Auto Text-Back (12s)',
            meta: 'Missed-Call Recovery · Twilio SMS',
            text: 'Hi Marcus, sorry we missed your call while with a patient! I can help check afternoon openings or answer pricing questions right here. Reply anytime.'
          },
          {
            id: 'm-8',
            role: 'inbound',
            time: '10:49 AM',
            text: 'Thanks — wanted to see if Acne & Skin Barrier Consult is open tomorrow at 4:30 PM?'
          },
          {
            id: 'm-9',
            role: 'outbound-ai',
            time: '10:49 AM',
            meta: 'AI Concierge · Checked Injectables Rm 3 in 0.4s',
            text: 'Tomorrow at 4:30 PM is open with Dr. Marco Reyes, MD ($95 · 30m, payable at clinic). Tap below to lock it via 1-tap SMS confirmation.',
            bookingCard: {
              serviceId: 'acne-consult',
              providerId: 'prov-3',
              date: 'Tomorrow',
              timeSlot: '4:30 PM',
              confirmedCode: null
            }
          }
        ]
      }
    ];

    var approvals = [
      {
        id: 'ap-1',
        title: 'Clinical Safety Escalation — Contraindication Review',
        detail: 'AI auto-paused on Chloe Morales IG DM referencing pregnancy & isotretinoin prior to Pico Laser.',
        risk: 'Clinical Guardrail',
        toolName: 'clinical.escalate_rn_review',
        requester: 'AI Concierge',
        queuedAt: '10:34 AM',
        linkedThreadId: 'th-2',
        linkedBookingId: null,
        actionLabel: 'Approve RN Sign-Off',
        proposedPayload: {
          thread_id: 'th-2',
          patient: 'C•••• M••••••',
          matched_terms: ['pregnant', 'isotretinoin'],
          action: 'CLEAR_ESCALATION_AFTER_RN_REPLY',
          route_to: 'Claire Dizon, RN'
        }
      },
      {
        id: 'ap-2',
        title: 'Extend Unconfirmed Soft-Hold (+2 Hours)',
        detail: 'Front desk requested pausing auto-release for Hannah Brooks (LUM-1043, Today 3:00 PM Hydra Suite 2) while awaiting 2-way SMS confirmation.',
        risk: 'Schedule Override',
        toolName: 'schedule.extend_soft_hold',
        requester: 'Maya Brooks (Front Desk)',
        queuedAt: '10:42 AM',
        linkedThreadId: null,
        linkedBookingId: 'bk-1043',
        actionLabel: 'Extend Hold +2h',
        proposedPayload: {
          booking_code: 'LUM-1043',
          resource: 'Hydra Suite 2',
          current_hold_min: 102,
          proposed_hold_min: 222,
          reason: 'Returning package holder awaiting lunch break reply'
        }
      }
    ];

    var logs = [
      {
        id: 'ev-101',
        traceId: 'tr_9f2a88',
        timestampIso: dates[0].isoDate + 'T15:42:11Z',
        time: '10:42:11',
        tenantId: 'lumina-austin-01',
        actor: 'System Sync',
        actorRole: 'AI Agent',
        toolName: 'audit.commit_trace',
        tier: 'TIER 3 · AUDIT',
        status: 'VERIFIED',
        decisionCode: 'ALLOW_AUTO',
        idempotencyKey: 'idem_lum_1041',
        latencyMs: 54,
        piiRedacted: true,
        action: 'Immutable Audit Commit — LUM-1041',
        target: 'Trace tr_9f2a88 · 0 blank fields · PII masked',
        payload: {
          trace_id: 'tr_9f2a88',
          booking_code: 'LUM-1041',
          patient_masked: 'L••••• B••••••',
          phone_masked: '+1 (512) •••-0148',
          gcal_event_id: 'gcal_9f2a881c',
          sheet_row: 1041,
          amount_due_today: 0,
          verification: 'MATCH_VERIFIED',
          pii_redacted: true
        }
      },
      {
        id: 'ev-102',
        traceId: 'tr_9f2a88',
        timestampIso: dates[0].isoDate + 'T15:42:10Z',
        time: '10:42:10',
        tenantId: 'lumina-austin-01',
        actor: 'Twilio SMS Hook',
        actorRole: 'System',
        toolName: 'sms.verify_2way_confirmation',
        tier: 'SMS · VERIFY',
        status: 'VERIFIED',
        decisionCode: 'ALLOW_AUTO',
        idempotencyKey: 'idem_lum_1041',
        latencyMs: 118,
        piiRedacted: true,
        action: '2-Way SMS Confirmed ("1") — LUM-1041',
        target: 'SMS slot lock confirmed · +1 (512) •••-0148',
        payload: {
          trace_id: 'tr_9f2a88',
          booking_code: 'LUM-1041',
          phone_masked: '+1 (512) •••-0148',
          reply_token: '1',
          otp_ref: 'OTP-4812',
          slot_lock: 'CONFIRMED_ZERO_PAY'
        }
      },
      {
        id: 'ev-103',
        traceId: 'tr_4c81e2',
        timestampIso: dates[0].isoDate + 'T15:34:05Z',
        time: '10:34:05',
        tenantId: 'lumina-austin-01',
        actor: 'Clinical Guardrail',
        actorRole: 'AI Agent',
        toolName: 'clinical.escalate_rn_review',
        tier: 'GUARDRAIL · RN',
        status: 'PAUSED',
        decisionCode: 'DENY_AUTO_HITL',
        idempotencyKey: 'idem_th2_esc',
        latencyMs: 88,
        piiRedacted: true,
        action: 'Clinical Safety Auto-Pause — Chloe Morales',
        target: 'Paused AI on IG DM · Routed to Claire Dizon, RN',
        payload: {
          trace_id: 'tr_4c81e2',
          thread_id: 'th-2',
          patient_masked: 'C•••• M••••••',
          rule: 'NO_CLINICAL_CONTRAINDICATION_GUESS',
          matched_terms: ['pregnant', 'isotretinoin'],
          ai_mode: 'PAUSED',
          routed_to: 'Claire Dizon, RN'
        }
      },
      {
        id: 'ev-104',
        traceId: 'tr_2e5f90',
        timestampIso: dates[0].isoDate + 'T14:40:12Z',
        time: '09:40:12',
        tenantId: 'lumina-austin-01',
        actor: 'Waitlist Engine',
        actorRole: 'AI Agent',
        toolName: 'waitlist.backfill_slot',
        tier: 'WAITLIST · FILLED',
        status: 'VERIFIED',
        decisionCode: 'ALLOW_AUTO',
        idempotencyKey: 'idem_lum_1044',
        latencyMs: 164,
        piiRedacted: true,
        action: 'Waitlist Slot Backfilled — LUM-1044',
        target: 'Hydra Suite 2 (' + tomorrowLabel + ' 11:00 AM) claimed via SMS',
        payload: {
          trace_id: 'tr_2e5f90',
          booking_code: 'LUM-1044',
          patient_masked: 'N•••••• R•••••',
          recovered_usd: 180,
          resource: 'Hydra Suite 2',
          slot: 'Tomorrow 11:00 AM'
        }
      },
      {
        id: 'ev-105',
        traceId: 'tr_7c1d40',
        timestampIso: dates[0].isoDate + 'T14:18:44Z',
        time: '09:18:44',
        tenantId: 'lumina-austin-01',
        actor: 'Portal Booking',
        actorRole: 'Patient',
        toolName: 'calendar.lock_resource',
        tier: 'TIER 1 · MCP',
        status: 'OK',
        decisionCode: 'ALLOW_AUTO',
        idempotencyKey: 'idem_lum_1042',
        latencyMs: 204,
        piiRedacted: true,
        action: 'Google Calendar & Sheets Sync — LUM-1042',
        target: 'Locked Injectables Rm 3 (' + todayLabel + ' 1:30 PM) · Row #1042',
        payload: {
          trace_id: 'tr_7c1d40',
          booking_code: 'LUM-1042',
          provider: 'Dr. Marco Reyes, MD',
          resource_lock: 'Injectables Rm 3',
          gcal_event_id: 'gcal_7c1d402b',
          sheet_row: 1042,
          idempotency_key: 'idem_lum_1042'
        }
      }
    ];

    return {
      schemaVersion: 3,
      datesAnchor: dates[0].isoDate,
      config: {
        tenantId: 'lumina-austin-01',
        clinicName: 'Lumina Aesthetics & MedSpa',
        branch: 'Austin Flagship · Suite 402',
        domain: 'book.luminamedspa.com/austin',
        timezone: 'CST · America/Chicago',
        hours: 'Mon–Sun · 9:30 AM – 7:00 PM',
        staffName: 'Dr. Elena Vance, MD',
        staffInitials: 'EV',
        frontDeskName: 'Maya Brooks',
        frontDeskInitials: 'MB',
        role: 'Owner',
        heroImage: 'assets/hero_clinic_banner.jpg',
        whiteLabel: false,
        brandLabel: 'Clinic Command OS',
        prepNote: 'Avoid active retinoids or exfoliants 48h prior to laser treatments. Arrive 10 mins early for topical numbing if needed.'
      },
      reservationPolicy: {
        requireSmsOtp: true,
        reminderCadence: ['48h', '24h', '2h'],
        autoReleaseHours: 2,
        freeRescheduleHours: 12,
        autoWaitlistBackfill: true
      },
      automations: {
        gcalTwoWayLock: true,
        sheetsSync: true,
        smsVerification: true,
        metaWebhook: true,
        aiKillSwitch: false
      },
      providerDelays: {},
      metrics: {
        aiHandledCount: 19,
        avgReplySec: 11,
        adInquiriesCount: 28,
        adBookedCount: 18
      },
      nextSequence: 1046,
      providers: DEFAULT_PROVIDERS.map(function (x) { return Object.assign({}, x); }),
      treatments: DEFAULT_TREATMENTS.map(function (x) {
        return Object.assign({}, x, { readinessChecks: x.readinessChecks.map(function (c) { return Object.assign({}, c); }) });
      }),
      patients: patients,
      internalNotes: internalNotes,
      bookings: bookings,
      idempotencyKeys: idempotencyKeys,
      waitlist: waitlist,
      waitlistOffers: {},
      approvals: approvals,
      resolvedApprovals: [],
      threads: threads,
      logs: logs
    };
  }

  global.CLINIC_CONFIG = {
    TIME_SLOTS: TIME_SLOTS,
    buildRollingDates: buildRollingDates,
    createInitialClinicState: createInitialClinicState
  };
})(window);
