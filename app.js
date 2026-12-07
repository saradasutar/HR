"use strict";
const CONFIG = Object.freeze({
    API_URL: "https://script.google.com/macros/s/AKfycbyc13F44x6wvxRVxO3zWo6JVaom2kS-AzrGZopnF7fXb1-l55hZuPyXbY7hA-sum25G/exec",
    CHANNEL: "ADG_HR_API_V1",
    FRONTEND_VERSION: "2.1.2",
    REQUIRED_BACKEND_VERSION: "1.6.4",
    REQUEST_TIMEOUT_MS: 45e3
  }),
  CORE_COLUMNS = ["Sl No.", "Employee Name", "Employee Code", "Designation", "Grp", "DoB", "DoR", "Cat", "DoJ Govt", "DoJ in Current Office", "Present/Permanent Address", "Mob", "Email", "AGE", "Strength Status", "Relieving Date", "Post Sensitivity", "REMARK ADMN"],
  DEFAULT_COLUMN_LABELS = Object.freeze(Object.assign(CORE_COLUMNS.reduce((e, t) => (e[t] = t, e), {}), {
    "DoJ in Current Office": "DoJ in ADG",
    "Present/Permanent Address": "Present/Permanent"
  })),
  STRENGTH_STATUSES = Object.freeze(["Present", "Relieved", "Transferred", "Retired", "Present Oth Off", "Relieved Oth Off", "Transferred Oth Off", "Retired Oth Off"]),
  SENSITIVITY_VALUES = Object.freeze(["Sensitive", "Non-Sensitive"]),
  COMPLETED_WORK_HISTORY_LABEL = "Completed Work History",
  CUSTOM_FIELD_MAX_LENGTH = 500,
  COLUMN_WIDTH_STORAGE_KEY = "hrDashboardColumnWidthsV159",
  REPORT_COLUMN_WIDTH_STORAGE_KEY = "hrDashboardReportColumnWidthsV166",
  REPORT_HEADER_FOOTER_STORAGE_KEY = "hrDashboardReportHeaderFooterV166",
  REPORT_ORIENTATION_STORAGE_KEY = "hrDashboardReportOrientationV166",
  REPORT_PAGE_SIZE_STORAGE_KEY = "hrDashboardReportPageSizeV166",
  REPORT_ALIGNMENT_STORAGE_KEY = "hrDashboardReportAlignmentV166",
  STAT_CARD_STORAGE_KEY = "hrDashboardStatCardSelectionV175",
  STICKY_FOCUS_ID_STORAGE_KEY = "hrDashboardStickyFocusIdV159",
  STICKY_FOCUS_COLLAPSED_STORAGE_KEY = "hrDashboardStickyFocusCollapsedV159",
  STICKY_FOCUS_LAYOUT_STORAGE_KEY = "hrDashboardStickyFocusLayoutV159",
  SIDEBAR_COLLAPSED_STORAGE_KEY = "hrDashboardSidebarCollapsedV184",
  STICKY_SIDE_TAB_LAYOUT_STORAGE_KEY = "hrDashboardStickySideTabLayoutV166",
  SESSION_LAST_ACTIVITY_KEY = "hrDashboardLastActivityV159",
  SESSION_EXIT_MARKER_KEY = "hrDashboardPageExitV159",
  SESSION_TIMEOUT_STORAGE_KEY = "hrDashboardSessionTimeoutMinutesV159",
  SESSION_ALLOWED_TIMEOUT_MINUTES = Object.freeze([5, 10, 15, 20, 30, 60, 120]),
  SESSION_DEFAULT_TIMEOUT_MINUTES = 30,
  SESSION_FALLBACK_TIMEOUT_MINUTES = 5,
  SESSION_WARNING_MS = 6e4,
  BACKEND_VERSION_CACHE_KEY = "hrDashboardBackendVersionV159",
  BACKEND_VERSION_CACHE_TTL_MS = 216e5,
  BACKEND_PROBE_DELAY_MS = 1800,
  AUTH_SESSION_KEYS = Object.freeze(["hrSessionToken", "hrRole", "hrDisplayName", "hrUsername", SESSION_LAST_ACTIVITY_KEY, SESSION_TIMEOUT_STORAGE_KEY]),
  STICKY_FOCUS_SIZES = Object.freeze([{
    className: "size-small",
    label: "Small",
    width: 280,
    height: 220
  }, {
    className: "size-medium",
    label: "Medium",
    width: 350,
    height: 300
  }, {
    className: "size-large",
    label: "Large",
    width: 440,
    height: 390
  }, {
    className: "size-xlarge",
    label: "X-Large",
    width: 540,
    height: 480
  }]),
  STICKY_FOCUS_MIN_WIDTH = 240,
  STICKY_FOCUS_MIN_HEIGHT = 150,
  COLUMN_WIDTH_MIN = 48,
  COLUMN_WIDTH_MAX = 480,
  COLUMN_FILTER_OPERATORS = Object.freeze([{
    value: "contains",
    label: "Contains"
  }, {
    value: "equals",
    label: "Is exactly"
  }, {
    value: "not-equals",
    label: "Is not"
  }, {
    value: "starts-with",
    label: "Starts with"
  }, {
    value: "filled",
    label: "Has any text"
  }, {
    value: "blank",
    label: "Is empty"
  }]),
  CSV_HEADER_ALIASES = Object.freeze({
    "DoJ in ADG": "DoJ in Current Office",
    "Present/Permanent": "Present/Permanent Address"
  }),
  DETAIL_SECTIONS = Object.freeze([{
    title: "Identity and posting",
    fields: ["Sl No.", "Employee Name", "Employee Code", "Designation", "Grp", "Cat"]
  }, {
    title: "Service details",
    fields: ["Strength Status", "Post Sensitivity", "Relieving Date", "DoJ Govt", "DoJ in Current Office", "DoR"]
  }, {
    title: "Personal and contact details",
    fields: ["DoB", "AGE", "Present/Permanent Address", "Mob", "Email"]
  }, {
    title: "Administration",
    fields: ["REMARK ADMN"]
  }]),
  DATE_REPORTS = Object.freeze({
    retirement: {
      field: "DoR",
      title: "Employees retiring"
    },
    "joining-govt": {
      field: "DoJ Govt",
      title: "Employees who joined Government"
    },
    "joining-office": {
      field: "DoJ in Current Office",
      title: "Employees who joined the current office"
    },
    relieving: {
      field: "Relieving Date",
      title: "Employees relieved / exited"
    }
  }),
  state = {
    token: sessionStorage.getItem("hrSessionToken") || "",
    role: sessionStorage.getItem("hrRole") || "",
    displayName: sessionStorage.getItem("hrDisplayName") || "",
    username: sessionStorage.getItem("hrUsername") || "",
    employees: [],
    columns: CORE_COLUMNS.slice(),
    customColumns: [],
    filtered: [],
    page: 1,
    sortColumn: "Sl No.",
    sortDirection: "asc",
    manualOrderActive: !1,
    savedOrderRestored: !1,
    savedManualOrders: readSavedManualOrders(),
    namedFilterViews: [],
    filterViewsLoadTimer: 0,
    leftPanelCountsLoadTimer: 0,
    activeFilterViewId: "",
    activeFilterViewName: "",
    search: "",
    detailEmployeeCode: "",
    filterDisplayColumns: [],
    fieldFilterColumns: [],
    columnFilterRules: [],
    dashboardColumns: readDashboardColumnPreference(),
    dashboardFilterPreference: readDashboardFilterPreference(),
    reportRows: [],
    reportColumns: [],
    reportPrintColumns: null,
    reportTitle: "",
    reportCriteria: "",
    reportType: "age",
    directEditEnabled: !1,
    headerEditEnabled: !1,
    inlineEditCode: "",
    columnLabels: Object.assign({}, DEFAULT_COLUMN_LABELS),
    headerLabelsDirty: !1,
    backendVersion: readCachedBackendVersion(),
    backendMismatchNotified: !1,
    backendProbeTimer: 0,
    employeeSearchIndex: new WeakMap,
    inlineWorkTargetCode: "",
    stickyNotes: [],
    stickyEditId: "",
    stickyFocusId: readStickyFocusId(),
    stickyFocusCollapsed: readStickyFocusCollapsed(),
    stickyFocusLayout: readStickyFocusLayout(),
    stickyFocusDrag: null,
    stickyFocusToggleMoved: !1,
    stickySideTabDrag: null,
    stickySideTabMoved: !1,
    stickySideTabLayout: readStickySideTabLayout(),
    statCardSelection: null,
    stickyFocusResize: null,
    stickyFocusResizeObserver: null,
    stickyNotesLoadTimer: 0,
    diaryEntries: [],
    diaryView: "recent",
    diaryCalendarMonth: (new Date).toISOString().slice(0, 7),
    diaryCalendarSelectedDate: "",
    diaryEditId: "",
    fileRecords: [],
    fileRecordEditId: "",
    sessionTimeoutMinutes: normalizeSessionTimeoutMinutes(sessionStorage.getItem(SESSION_TIMEOUT_STORAGE_KEY), 5),
    sessionIdleTimer: 0,
    sessionWarningTimer: 0,
    sessionWarningCountdownTimer: 0,
    sessionHeartbeatTimer: 0,
    sessionLastActivityWrite: 0,
    sessionLastHeartbeat: 0,
    logoutInProgress: !1
  },
  $ = e => document.getElementById(e),
  refs = {};

function init() {
  ["loginView", "dashboardView", "loginForm", "username", "password", "togglePassword", "rememberUsername", "loginButton", "loginError", "loginFrontendVersion", "loginBackendVersion", "dashboardFrontendVersion", "dashboardBackendVersion", "logoutButton", "refreshButton", "lastUpdated", "displayName", "roleLabel", "userInitial", "statCardGrid", "customizeStatsButton", "statCardDialog", "statCardPickerSummary", "statCardOptions", "resetStatCardsButton", "resultSummary", "globalSearch", "groupFilter", "categoryFilter", "statusFilter", "sensitivityFilter", "clearFilters", "employeeTableWrap", "employeeTable", "tableHead", "tableBody", "emptyState", "tableScrollUp", "tableScrollDown", "pageInfo", "exportButton", "importButton", "replaceAllButton", "printFilteredButton", "chooseColumnsButton", "resetColumnWidthsButton", "chooseFiltersButton", "savedViewsButton", "saveOrderButton", "resetOrderButton", "directEditToggle", "editHeadersButton", "saveHeadersButton", "resetHeadersButton", "fieldFilterEditBar", "fieldFilterSummary", "fieldFilterPicker", "fieldFilterPickerSummary", "fieldFilterOptions", "applyFieldFilter", "clearFieldFilter", "dataLoadStatus", "dataLoadStatusTitle", "dataLoadStatusMessage", "retryEmployeeLoadButton", "csvFileInput", "replaceCsvFileInput", "backupButton", "addEmployeeButton", "manageColumnsButton", "employeeDialog", "employeeForm", "employeeDialogTitle", "originalEmployeeCode", "employeeFormError", "saveEmployeeButton", "fieldEmployeeName", "fieldEmployeeCode", "fieldDesignation", "fieldGroup", "fieldRemarks", "fieldDoB", "fieldDoR", "fieldCategory", "fieldDoJGovt", "fieldDoJOfficeLabel", "fieldDoJOffice", "fieldAddress", "fieldPostSensitivity", "fieldStrengthStatus", "fieldRelievingDate", "relievingDateHint", "fieldMobile", "fieldEmail", "fieldAge", "customEmployeeFields", "pendingWorkArchiveToolbar", "pendingWorkArchiveToolbarNote", "pendingWorkArchiveButton", "pendingWorkArchiveSection", "pendingWorkArchiveSummary", "pendingWorkArchiveNote", "pendingWorkItemList", "moveCompletedWorkButton", "completedWorkHistoryDetails", "completedWorkHistoryCount", "completedWorkHistoryList", "inlineWorkDialog", "inlineWorkEmployeeName", "inlineWorkNote", "inlineWorkItemList", "inlineWorkHistoryCount", "inlineWorkHistoryList", "inlineWorkError", "inlineMoveWorkButton", "loadingOverlay", "loadingText", "toastRegion", "employeeDetailsDialog", "detailsAvatar", "detailsEmployeeName", "detailsEmployeeSubtitle", "detailsStrengthStatus", "detailsPostSensitivity", "employeeDetailsContent", "detailsEditButton", "reportsButton", "reportDialog", "reportForm", "reportType", "reportReferenceField", "reportReferenceDate", "reportAgeMinField", "reportAgeMin", "reportAgeMaxField", "reportAgeMax", "reportFromField", "reportFromDate", "reportToField", "reportToDate", "reportValueField", "reportValueLabel", "reportValue", "reportTextField", "reportTextValue", "reportResetButton", "reportTitle", "reportCriteria", "reportCount", "reportGeneratedAt", "reportTableWrap", "reportTable", "reportTableHead", "reportTableBody", "reportEmptyState", "reportEmptyTitle", "reportEmptyHint", "reportFooterSummary", "reportExportButton", "reportPrintButton", "reportPrintColumnsField", "reportPrintColumnsPicker", "reportPrintColumnsSummary", "reportPrintColumnsOptions", "reportPrintColumnsSelectAll", "reportPrintColumnsDeselectAll", "reportPrintColumnsReset", "resetReportColumnWidthsButton", "reportHeaderNote", "reportFooterNote", "reportFooterSignatures", "reportFooterRepeat", "reportHeaderNoteDisplay", "reportPrintFooter", "reportFooterNoteDisplay", "reportSignatureBlock", "reportOrientationLandscape", "reportOrientationPortrait", "reportPageSize", "reportAlignmentField", "reportColumnAlignment", "reportShowHeading", "reportPrintHeading", "changePasswordButton", "passwordDialog", "passwordForm", "currentPassword", "newPassword", "confirmPassword", "passwordFormError", "administrationButton", "administrationDialog", "securitySettingsForm", "sessionTimeoutMinutes", "currentSessionTimeout", "securitySettingsError", "saveSecuritySettingsButton", "loginSessionSecurityNote", "sessionWarningDialog", "sessionWarningCountdown", "sessionWarningMessage", "staySignedInButton", "warningSignOutButton", "columnViewDialog", "columnViewList", "columnViewCount", "applyColumnViewButton", "restoreAllColumnsButton", "filterViewDialog", "filterViewSummary", "filterViewSearch", "filterViewGroup", "filterViewCategory", "filterViewStatus", "filterViewSensitivity", "filterViewSortColumn", "filterViewSortDirection", "filterScrollUp", "filterScrollDown", "savedFilterViewsPanel", "savedFilterViewCount", "savedFilterViewList", "savedFilterViewEmpty", "savedFilterViewName", "saveNamedFilterViewButton", "columnFilterRuleList", "columnFilterRuleEmpty", "filterViewError", "addColumnFilterRuleButton", "applyFilterViewButton", "clearFilterViewButton", "columnManagerDialog", "columnManagerForm", "newColumnName", "customColumnList", "customColumnEmpty", "columnManagerError", "stickyNotesButton", "stickyActiveCount", "stickyNotesDialog", "stickyNoteForm", "stickyNoteType", "stickyNoteTitle", "stickyNoteDueDate", "stickyNoteDetails", "saveStickyNoteButton", "cancelStickyEditButton", "stickyNoteError", "stickyActiveSummary", "stickyActiveList", "stickyActiveEmpty", "stickyCompletedCount", "stickyCompletedList", "stickyCompletedEmpty", "stickySideTab", "stickySideCount", "stickyFocusNote", "stickyFocusDragHandle", "stickyFocusToggle", "stickyFocusType", "stickyFocusTitle", "stickyFocusChevron", "stickyFocusBody", "stickyFocusDetails", "stickyFocusDue", "stickyFocusSizeDown", "stickyFocusSizeLabel", "stickyFocusSizeUp", "stickyFocusEdit", "stickyFocusComplete", "stickyFocusResetLayout", "stickyFocusManage", "stickyFocusUnpin", "stickyFocusResizeGrip", "workDiaryButton", "workDiaryDialog", "diaryEntryForm", "diaryEntryId", "diaryEntryDate", "diaryEntryTitle", "diaryEntryDetails", "diaryEntryCategory", "diaryEntryTags", "diaryEntryEmployee", "diaryEmployeeSuggestions", "diaryEntryVisibility", "diaryEntryLearning", "diaryEntryImportant", "diaryEntryMonthly", "diaryEntryFollowUp", "diaryEntryDueRow", "diaryEntryDueDate", "sidebarQuickDiaryDueRow", "sidebarQuickDiaryDueDate", "diaryEntryError", "saveDiaryEntryButton", "cancelDiaryEditButton", "diaryFormHeading", "diarySearch", "diarySearchClear", "diaryMonthFilter", "diaryYearFilter", "diaryCategoryFilter", "diarySourceFilter", "diaryRecentLimit", "clearDiaryFiltersButton", "printDiaryButton", "diaryPrintArea", "diaryPrintTitle", "diaryPrintMeta", "diaryPrintList", "diaryResultSummary", "diaryLearningCount", "diaryEntryList", "diaryEmptyState", "diaryTitleCounter", "diaryCalendarWrap", "diaryCalPrevMonth", "diaryCalNextMonth", "diaryCalMonthLabel", "diaryCalendarGrid", "diaryCalendarDayEntries", "dashboardSidebar", "sidebarToggle", "sidebarBackdrop", "sidebarHomeButton", "workDiaryCount", "fileRegisterCount", "sidebarQuickDiaryForm", "sidebarQuickDiaryInput", "sidebarQuickDiaryError", "sidebarQuickDiarySearch", "sidebarQuickDiaryPrint", "sidebarQuickDiaryList", "sidebarQuickDiaryEmpty", "sidebarQuickDiaryOpenFull", "fileRegisterButton", "fileRegisterDialog", "fileRecordForm", "fileRecordId", "fileRecordFormHeading", "fileRecordNo", "fileRecordSubject", "fileRecordCategory", "fileRecordSection", "fileRecordStatus", "fileRecordRemarks", "fileRecordLink", "fileRecordError", "saveFileRecordButton", "cancelFileRecordEditButton", "fileRecordSearch", "fileRecordStatusFilter", "clearFileRecordSearchButton", "fileRecordSummary", "fileRecordList", "fileRecordEmpty", "fileRegisterStorageNote", "fileRegisterSpreadsheetUrl"].forEach(e => {
    refs[e] = $(e)
  });
  initialiseSessionSecurity(repairStoredSession());
  const e = localStorage.getItem("hrRememberedUsername") || "";
  refs.username.value = e, refs.rememberUsername.checked = Boolean(e), refs.loginForm.addEventListener("submit", handleLogin), refs.togglePassword.addEventListener("click", togglePasswordVisibility), refs.logoutButton.addEventListener("click", logout), refs.refreshButton.addEventListener("click", () => loadEmployees(!0).catch(() => {})), refs.globalSearch.addEventListener("input", debounce(applyFilters, 140)), refs.groupFilter.addEventListener("change", applyFilters), refs.categoryFilter.addEventListener("change", applyFilters), refs.statusFilter.addEventListener("change", applyFilters), refs.sensitivityFilter.addEventListener("change", applyFilters), refs.clearFilters.addEventListener("click", clearFilters), refs.retryEmployeeLoadButton.addEventListener("click", () => loadEmployees(!0).catch(() => {})), refs.employeeTableWrap.addEventListener("scroll", updateDirectoryScrollButtons, {
    passive: !0
  }), refs.tableScrollUp.addEventListener("click", () => scrollEmployeeDirectory(-1)), refs.tableScrollDown.addEventListener("click", () => scrollEmployeeDirectory(1)), window.addEventListener("resize", debounce(updateDirectoryScrollButtons, 120)), refs.exportButton.addEventListener("click", exportFilteredCsv), refs.printFilteredButton.addEventListener("click", openFilteredReport), refs.chooseColumnsButton.addEventListener("click", openDashboardColumnChooser), refs.resetColumnWidthsButton.addEventListener("click", resetAllColumnWidths), refs.chooseFiltersButton.addEventListener("click", openDashboardFilterChooser), refs.savedViewsButton.addEventListener("click", openSavedFilterViews), refs.saveOrderButton.addEventListener("click", saveManualFilteredOrder), refs.resetOrderButton.addEventListener("click", resetManualFilteredOrder), refs.columnViewList.addEventListener("click", handleDashboardColumnOrder), refs.columnViewList.addEventListener("change", updateDashboardColumnCount), refs.applyColumnViewButton.addEventListener("click", applyDashboardColumnView), refs.restoreAllColumnsButton.addEventListener("click", restoreAllDashboardColumns), refs.filterViewDialog.addEventListener("input", updateFilterViewSummary), refs.filterViewDialog.addEventListener("change", updateFilterViewSummary), refs.filterViewDialog.addEventListener("scroll", updateFilterScrollButtons, {
    passive: !0
  }), refs.filterScrollUp.addEventListener("click", () => scrollFilterDialog(-1)), refs.filterScrollDown.addEventListener("click", () => scrollFilterDialog(1)), refs.savedFilterViewsPanel.addEventListener("toggle", () => setTimeout(updateFilterScrollButtons, 0)), refs.savedFilterViewList.addEventListener("click", handleNamedFilterViewAction), refs.saveNamedFilterViewButton.addEventListener("click", saveNamedFilterView), refs.savedFilterViewName.addEventListener("keydown", e => {
    "Enter" === e.key && (e.preventDefault(), saveNamedFilterView())
  }), refs.columnFilterRuleList.addEventListener("change", handleColumnFilterRuleChange), refs.columnFilterRuleList.addEventListener("click", handleColumnFilterRuleAction), refs.addColumnFilterRuleButton.addEventListener("click", addColumnFilterRule), refs.applyFilterViewButton.addEventListener("click", applyDashboardFilterView), refs.clearFilterViewButton.addEventListener("click", clearDashboardFilterView), refs.directEditToggle.addEventListener("click", toggleDirectEdit), refs.editHeadersButton.addEventListener("click", toggleHeaderEdit), refs.saveHeadersButton.addEventListener("click", saveHeaderLabels), refs.resetHeadersButton.addEventListener("click", resetHeaderLabels), refs.importButton.addEventListener("click", () => refs.csvFileInput.click()), refs.csvFileInput.addEventListener("change", importCsv), refs.replaceAllButton.addEventListener("click", () => refs.replaceCsvFileInput.click()), refs.replaceCsvFileInput.addEventListener("change", replaceAllCsv), refs.backupButton.addEventListener("click", createBackup), refs.addEmployeeButton.addEventListener("click", () => openEmployeeDialog()), refs.stickyNotesButton.addEventListener("click", openStickyNotes), refs.stickySideTab.addEventListener("click", handleStickySideTabClick), refs.stickySideTab.addEventListener("pointerdown", startStickySideTabDrag), window.addEventListener("pointermove", moveStickySideTabDrag), window.addEventListener("pointerup", endStickySideTabDrag), window.addEventListener("pointercancel", endStickySideTabDrag), refs.stickyNoteForm.addEventListener("submit", saveStickyNote), refs.stickyActiveList.addEventListener("click", handleStickyNoteAction), refs.stickyCompletedList.addEventListener("click", handleStickyNoteAction), refs.cancelStickyEditButton.addEventListener("click", cancelStickyEdit), refs.stickyFocusToggle.addEventListener("click", toggleStickyFocus), refs.stickyFocusToggle.addEventListener("pointerdown", startStickyFocusToggleDrag), refs.stickyFocusToggle.addEventListener("keydown", e => {
    state.stickyFocusCollapsed && moveStickyFocusWithKeyboard(e)
  }), refs.stickyFocusDragHandle.addEventListener("pointerdown", startStickyFocusDrag), refs.stickyFocusDragHandle.addEventListener("keydown", moveStickyFocusWithKeyboard), window.addEventListener("pointermove", moveStickyFocusDrag), window.addEventListener("pointerup", endStickyFocusDrag), window.addEventListener("pointercancel", endStickyFocusDrag), refs.stickyFocusResizeGrip.addEventListener("pointerdown", startStickyFocusResize), refs.stickyFocusResizeGrip.addEventListener("keydown", resizeStickyFocusWithKeyboard), window.addEventListener("pointermove", moveStickyFocusResize), window.addEventListener("pointerup", endStickyFocusResize), window.addEventListener("pointercancel", endStickyFocusResize), refs.stickyFocusSizeDown.addEventListener("click", () => changeStickyFocusSize(-1)), refs.stickyFocusSizeUp.addEventListener("click", () => changeStickyFocusSize(1)), refs.stickyFocusEdit.addEventListener("click", editPinnedStickyNote), refs.stickyFocusComplete.addEventListener("click", () => completeStickyNote(refs.stickyFocusComplete)), refs.stickyFocusResetLayout.addEventListener("click", resetStickyFocusLayout), refs.stickyFocusManage.addEventListener("click", openStickyNotes), refs.stickyFocusUnpin.addEventListener("click", unpinStickyFocus), window.addEventListener("resize", debounce(() => {
    applyStickyFocusLayout(), applyStickySideTabLayout()
  }, 120)), refs.stickyNoteDetails.addEventListener("input", autoFitStickyDetailsInput), refs.sidebarToggle.addEventListener("click", toggleSidebar), refs.sidebarBackdrop.addEventListener("click", closeMobileSidebar), refs.sidebarHomeButton.addEventListener("click", scrollToEmployeeDirectory), refs.dashboardSidebar.querySelectorAll(".sidebar-nav-item").forEach(e => e.addEventListener("click", () => {
    isMobileSidebarWidth() && closeMobileSidebar()
  })), window.addEventListener("resize", debounce(() => {
    isMobileSidebarWidth() || (refs.dashboardSidebar.classList.remove("mobile-open"), refs.sidebarBackdrop.hidden = !0, refs.sidebarToggle.setAttribute("aria-expanded", String(!refs.dashboardSidebar.classList.contains("collapsed"))))
  }, 150)), refs.workDiaryButton.addEventListener("click", openWorkDiary), refs.sidebarQuickDiaryForm.addEventListener("submit", saveSidebarQuickDiaryEntry), refs.sidebarQuickDiaryForm.elements.namedItem("quickFollow").addEventListener("change", hrUpdateFollowupDates_), refs.sidebarQuickDiaryInput.addEventListener("keydown", e => {
    (e.metaKey || e.ctrlKey) && "Enter" === e.key && (e.preventDefault(), refs.sidebarQuickDiaryForm.requestSubmit ? refs.sidebarQuickDiaryForm.requestSubmit() : saveSidebarQuickDiaryEntry(new Event("submit", {
      cancelable: !0
    })))
  }), refs.sidebarQuickDiarySearch.addEventListener("input", debounce(renderSidebarQuickDiaryList, 120)), refs.sidebarQuickDiaryList.addEventListener("click", handleSidebarQuickDiaryListClick), refs.sidebarQuickDiaryPrint.addEventListener("click", printSidebarQuickDiaryList), refs.sidebarQuickDiaryOpenFull.addEventListener("click", openWorkDiary), refs.diaryEntryForm.addEventListener("submit", saveDiaryEntry), refs.diaryEntryFollowUp.addEventListener("change", hrUpdateFollowupDates_), refs.diaryEntryForm.addEventListener("keydown", handleDiaryFormShortcut), refs.diaryEntryTitle.addEventListener("input", updateDiaryTitleCounter), refs.diaryEntryDetails.addEventListener("input", autoGrowDiaryDetails), refs.cancelDiaryEditButton.addEventListener("click", resetDiaryForm), refs.diaryEntryList.addEventListener("click", handleDiaryAction), refs.diaryCalendarDayEntries && refs.diaryCalendarDayEntries.addEventListener("click", handleDiaryAction), refs.diarySearch.addEventListener("input", handleDiarySearchInput), refs.diarySearch.addEventListener("input", debounce(renderDiaryEntries, 120)), refs.diarySearchClear.addEventListener("click", clearDiarySearchOnly), [refs.diaryMonthFilter, refs.diaryYearFilter, refs.diaryCategoryFilter, refs.diarySourceFilter, refs.diaryRecentLimit].forEach(e => e.addEventListener("change", renderDiaryEntries)), refs.clearDiaryFiltersButton.addEventListener("click", clearDiaryFilters), refs.printDiaryButton.addEventListener("click", printDiaryEntries), refs.diaryCalPrevMonth && refs.diaryCalPrevMonth.addEventListener("click", () => changeDiaryCalendarMonth(-1)), refs.diaryCalNextMonth && refs.diaryCalNextMonth.addEventListener("click", () => changeDiaryCalendarMonth(1)), refs.diaryCalendarGrid && refs.diaryCalendarGrid.addEventListener("click", handleDiaryCalendarClick), document.querySelectorAll("[data-diary-view]").forEach(e => e.addEventListener("click", () => {
    state.diaryView = e.dataset.diaryView, renderDiaryEntries()
  })), refs.fileRegisterButton.addEventListener("click", openFileRegister), refs.fileRecordForm.addEventListener("submit", saveFileRecord), refs.cancelFileRecordEditButton.addEventListener("click", resetFileRecordForm), refs.fileRecordList.addEventListener("click", handleFileRecordAction), refs.fileRecordSearch.addEventListener("input", debounce(renderFileRecords, 120)), refs.fileRecordStatusFilter.addEventListener("change", renderFileRecords), refs.clearFileRecordSearchButton.addEventListener("click", () => {
    refs.fileRecordSearch.value = "", refs.fileRecordStatusFilter.value = "", renderFileRecords()
  }), refs.manageColumnsButton.addEventListener("click", openColumnManager), refs.columnManagerForm.addEventListener("submit", addCustomColumn), refs.customColumnList.addEventListener("click", handleColumnManagerAction), refs.customizeStatsButton.addEventListener("click", openStatCardDialog), refs.statCardOptions.addEventListener("change", handleStatCardToggle), refs.resetStatCardsButton.addEventListener("click", resetStatCardSelection), refs.reportsButton.addEventListener("click", openReports), refs.reportForm.addEventListener("submit", generateReport), refs.reportType.addEventListener("change", updateReportControls), refs.reportResetButton.addEventListener("click", () => resetReportForm(!0)), refs.reportExportButton.addEventListener("click", exportReportCsv), refs.reportPrintButton.addEventListener("click", printReport), refs.reportPrintColumnsOptions && refs.reportPrintColumnsOptions.addEventListener("change", handleReportPrintColumnsChange), refs.reportPrintColumnsSelectAll && refs.reportPrintColumnsSelectAll.addEventListener("click", selectAllReportPrintColumns), refs.reportPrintColumnsDeselectAll && refs.reportPrintColumnsDeselectAll.addEventListener("click", deselectAllReportPrintColumns), refs.reportPrintColumnsReset && refs.reportPrintColumnsReset.addEventListener("click", resetReportPrintColumns), refs.resetReportColumnWidthsButton && refs.resetReportColumnWidthsButton.addEventListener("click", resetAllReportColumnWidths), refs.reportHeaderNote && (refs.reportHeaderNote.addEventListener("input", updateReportHeaderFooterDisplay), refs.reportFooterNote.addEventListener("input", updateReportHeaderFooterDisplay), refs.reportFooterSignatures.addEventListener("change", updateReportHeaderFooterDisplay), refs.reportFooterRepeat.addEventListener("change", updateReportHeaderFooterDisplay), refs.reportShowHeading.addEventListener("change", updateReportHeaderFooterDisplay), initReportHeaderFooterFields()), refs.reportOrientationLandscape && (refs.reportOrientationLandscape.addEventListener("change", handleReportOrientationChange), refs.reportOrientationPortrait.addEventListener("change", handleReportOrientationChange), refs.reportPageSize && refs.reportPageSize.addEventListener("change", handleReportPageSizeChange), initReportOrientationField()), refs.reportColumnAlignment && (refs.reportColumnAlignment.addEventListener("change", handleReportAlignmentChange), initReportAlignmentField()), document.querySelectorAll("[data-report-preset]").forEach(e => e.addEventListener("click", applyReportPreset)), window.addEventListener("afterprint", () => document.body.classList.remove("printing-report", "printing-diary")), refs.employeeForm.addEventListener("submit", saveEmployee), refs.fieldDoB.addEventListener("change", updateCalculatedFields), refs.fieldStrengthStatus.addEventListener("change", updateStrengthDateState), refs.customEmployeeFields.addEventListener("input", handleCustomEmployeeFieldInput), refs.pendingWorkItemList.addEventListener("change", updateMoveCompletedWorkButton), refs.pendingWorkArchiveButton.addEventListener("click", openPendingWorkArchive), refs.moveCompletedWorkButton.addEventListener("click", moveSelectedWorkToCompleted), refs.inlineWorkItemList.addEventListener("change", updateInlineMoveWorkButton), refs.inlineMoveWorkButton.addEventListener("click", moveInlineSelectedWork), refs.inlineWorkDialog.addEventListener("close", () => {
    state.inlineWorkTargetCode = ""
  }), refs.changePasswordButton.addEventListener("click", () => refs.passwordDialog.showModal()), refs.administrationButton.addEventListener("click", openAdministrationSettings), refs.securitySettingsForm.addEventListener("submit", saveSecuritySettings), refs.staySignedInButton.addEventListener("click", staySignedIn), refs.warningSignOutButton.addEventListener("click", () => performLogout("You have been signed out.")), refs.sessionWarningDialog.addEventListener("cancel", e => e.preventDefault()), refs.detailsEditButton.addEventListener("click", editSelectedEmployee), refs.fieldFilterOptions.addEventListener("change", updateFieldFilterPickerSummary), refs.applyFieldFilter.addEventListener("click", applyParticularFieldFilter), refs.clearFieldFilter.addEventListener("click", resetParticularFieldFilter), refs.passwordForm.addEventListener("submit", changePassword), document.querySelectorAll("[data-close-dialog]").forEach(e => {
    e.addEventListener("click", () => $(e.dataset.closeDialog).close())
  }), document.addEventListener("keydown", handleKeyboardShortcut), refs.tableBody.addEventListener("click", handleTableAction), refs.tableBody.addEventListener("keydown", handleTableKeydown), refs.tableBody.addEventListener("change", handleInlineFieldChange), refs.tableBody.addEventListener("input", handleInlineLongTextResize), refs.tableHead.addEventListener("input", handleHeaderLabelInput), buildTableHeader(), updateSavedViewsButton(), renderVersionLabels(), scheduleBackendVersionProbe(), state.token ? restoreSession() : showLogin()
}

function clearAuthSessionStorage() {
  AUTH_SESSION_KEYS.forEach(e => sessionStorage.removeItem(e))
}

function normalizeSessionTimeoutMinutes(e, t = 5) {
  const r = Number(e);
  return SESSION_ALLOWED_TIMEOUT_MINUTES.includes(r) ? r : t
}

function sessionIdleTimeoutMs() {
  return 60 * normalizeSessionTimeoutMinutes(state.sessionTimeoutMinutes) * 1e3
}

function formatSessionTimeoutLabel(e) {
  return e >= 60 && e % 60 === 0 ? `${e/60} hour${e>60?"s":""}` : `${e} minutes`
}

function applySessionTimeoutResponse(e, t = !0) {
  const r = e && SESSION_ALLOWED_TIMEOUT_MINUTES.includes(Number(e.sessionTimeoutMinutes));
  return state.sessionTimeoutMinutes = r ? Number(e.sessionTimeoutMinutes) : t ? 5 : state.sessionTimeoutMinutes, state.token && sessionStorage.setItem(SESSION_TIMEOUT_STORAGE_KEY, String(state.sessionTimeoutMinutes)), updateSessionSecurityText(), state.sessionTimeoutMinutes
}

function updateSessionSecurityText() {
  const e = normalizeSessionTimeoutMinutes(state.sessionTimeoutMinutes),
    t = formatSessionTimeoutLabel(e);
  refs.loginSessionSecurityNote && (refs.loginSessionSecurityNote.textContent = `🔐 Automatic sign-out after ${t} of inactivity or after leaving/closing the dashboard.`), refs.currentSessionTimeout && (refs.currentSessionTimeout.textContent = t), refs.sessionTimeoutMinutes && (refs.sessionTimeoutMinutes.value = String(e))
}

function repairStoredSession() {
  const e = Date.now(),
    t = state.token;
  let r = !1;
  try {
    r = Boolean(localStorage.getItem(SESSION_EXIT_MARKER_KEY))
  } catch {}
  const s = Number(sessionStorage.getItem(SESSION_LAST_ACTIVITY_KEY) || 0),
    o = Boolean(state.token) && (!s || e - s >= sessionIdleTimeoutMs()),
    i = Boolean(state.token) && r;
  try {
    localStorage.removeItem(SESSION_EXIT_MARKER_KEY)
  } catch {}
  return o || i ? (clearAuthSessionStorage(), state.token = "", state.role = "", state.displayName = "", state.username = "", t) : (state.token || (clearAuthSessionStorage(), state.role = "", state.displayName = "", state.username = ""), "")
}

function initialiseSessionSecurity(e) {
  e && sendLogoutBeacon(e), ["pointerdown", "keydown", "touchstart", "wheel"].forEach(e => {
    window.addEventListener(e, recordSessionActivity, {
      passive: !0
    })
  }), window.addEventListener("scroll", recordSessionActivity, {
    passive: !0,
    capture: !0
  }), document.addEventListener("visibilitychange", () => {
    document.hidden || checkSessionActivity()
  }), window.addEventListener("pagehide", markDashboardPageExit), window.addEventListener("pageshow", e => {
    e.persisted && state.token && performLogout("For your security, please sign in again after returning to the dashboard.")
  }), updateSessionSecurityText()
}

function recordSessionActivity(e) {
  if (!state.token || refs.dashboardView.hidden) return;
  if (e && !1 === e.isTrusted) return;
  if (refs.sessionWarningDialog && refs.sessionWarningDialog.open) return;
  const t = Date.now();
  t - state.sessionLastActivityWrite < 1e3 || (state.sessionLastActivityWrite = t, sessionStorage.setItem(SESSION_LAST_ACTIVITY_KEY, String(t)), clearSessionWarning(), armSessionIdleTimer(), scheduleSessionHeartbeat(t))
}

function scheduleSessionHeartbeat(e = Date.now()) {
  if (clearTimeout(state.sessionHeartbeatTimer), !state.token) return;
  const t = Math.max(0, 12e4 - (e - state.sessionLastHeartbeat));
  state.sessionHeartbeatTimer = window.setTimeout(sendSessionHeartbeat, t)
}
async function sendSessionHeartbeat() {
  if (state.sessionHeartbeatTimer = 0, state.token && !refs.dashboardView.hidden) try {
    const e = await apiRequest("ping", {});
    state.sessionLastHeartbeat = Date.now(), applySessionTimeoutResponse(e), armSessionIdleTimer()
  } catch {}
}

function armSessionIdleTimer() {
  if (clearTimeout(state.sessionIdleTimer), clearTimeout(state.sessionWarningTimer), !state.token) return;
  const e = Number(sessionStorage.getItem(SESSION_LAST_ACTIVITY_KEY) || 0),
    t = Math.max(0, sessionIdleTimeoutMs() - (Date.now() - e)),
    r = t - 6e4;
  r <= 0 && t > 0 ? showSessionWarning() : r > 0 && (state.sessionWarningTimer = window.setTimeout(showSessionWarning, r + 20)), state.sessionIdleTimer = window.setTimeout(checkSessionActivity, t + 50)
}

function checkSessionActivity() {
  if (!state.token) return;
  const e = Number(sessionStorage.getItem(SESSION_LAST_ACTIVITY_KEY) || 0);
  !e || Date.now() - e >= sessionIdleTimeoutMs() ? performLogout(`You were signed out automatically after ${formatSessionTimeoutLabel(normalizeSessionTimeoutMinutes(state.sessionTimeoutMinutes))} of inactivity.`) : armSessionIdleTimer()
}

function showSessionWarning() {
  if (!state.token || refs.dashboardView.hidden) return;
  const e = Number(sessionStorage.getItem(SESSION_LAST_ACTIVITY_KEY) || 0),
    t = sessionIdleTimeoutMs() - (Date.now() - e);
  !e || t <= 0 ? checkSessionActivity() : t > 61e3 ? armSessionIdleTimer() : (updateSessionWarningCountdown(), refs.sessionWarningDialog.open || refs.sessionWarningDialog.showModal(), clearInterval(state.sessionWarningCountdownTimer), state.sessionWarningCountdownTimer = window.setInterval(updateSessionWarningCountdown, 1e3))
}

function updateSessionWarningCountdown() {
  const e = Number(sessionStorage.getItem(SESSION_LAST_ACTIVITY_KEY) || 0),
    t = Math.max(0, Math.ceil((sessionIdleTimeoutMs() - (Date.now() - e)) / 1e3)),
    r = String(t % 60).padStart(2, "0");
  refs.sessionWarningCountdown.textContent = `${Math.floor(t/60)}:${r}`, refs.sessionWarningMessage.textContent = `Your ${formatSessionTimeoutLabel(normalizeSessionTimeoutMinutes(state.sessionTimeoutMinutes))} inactivity limit is almost reached.`, t <= 0 && checkSessionActivity()
}

function clearSessionWarning() {
  clearInterval(state.sessionWarningCountdownTimer), state.sessionWarningCountdownTimer = 0, refs.sessionWarningDialog && refs.sessionWarningDialog.open && refs.sessionWarningDialog.close()
}
async function staySignedIn() {
  if (state.token) {
    setButtonBusy(refs.staySignedInButton, !0, "Checking…");
    try {
      applySessionTimeoutResponse(await apiRequest("ping", {}));
      const e = Date.now();
      state.sessionLastActivityWrite = e, state.sessionLastHeartbeat = e, sessionStorage.setItem(SESSION_LAST_ACTIVITY_KEY, String(e)), clearSessionWarning(), armSessionIdleTimer(), showToast("Session continued.")
    } catch (e) {
      "SESSION_EXPIRED" !== e.code && showToast(friendlyError(e), !0)
    } finally {
      setButtonBusy(refs.staySignedInButton, !1, "Stay signed in")
    }
  }
}

function markDashboardPageExit() {
  if (state.token) {
    try {
      localStorage.setItem(SESSION_EXIT_MARKER_KEY, String(Date.now()))
    } catch {}
    sendLogoutBeacon(state.token)
  }
}

function sendLogoutBeacon(e) {
  if (e && isApiConfigured() && navigator.sendBeacon) try {
    const t = `logout_${Date.now()}_${Math.random().toString(36).slice(2)}`,
      r = JSON.stringify({
        action: "logout",
        data: {},
        token: e,
        requestId: t,
        origin: location.origin
      });
    navigator.sendBeacon(CONFIG.API_URL, new URLSearchParams({
      payload: r
    }))
  } catch {}
}

function renderVersionLabels() {
  const e = `v${CONFIG.FRONTEND_VERSION}`,
    t = state.backendVersion ? `v${state.backendVersion}` : "Not connected";
  refs.loginFrontendVersion && (refs.loginFrontendVersion.textContent = e), refs.dashboardFrontendVersion && (refs.dashboardFrontendVersion.textContent = e), refs.loginBackendVersion && (refs.loginBackendVersion.textContent = t), refs.dashboardBackendVersion && (refs.dashboardBackendVersion.textContent = t)
}

function readCachedBackendVersion() {
  try {
    const e = JSON.parse(localStorage.getItem(BACKEND_VERSION_CACHE_KEY) || "null");
    return !e || !e.version || Date.now() - Number(e.savedAt || 0) > 216e5 ? "" : String(e.version).trim()
  } catch {
    return ""
  }
}

function cacheBackendVersion(e) {
  const t = String(e || "").trim();
  if (t) try {
    localStorage.setItem(BACKEND_VERSION_CACHE_KEY, JSON.stringify({
      version: t,
      savedAt: Date.now()
    }))
  } catch {}
}

function cancelBackendVersionProbe() {
  state.backendProbeTimer && (window.clearTimeout(state.backendProbeTimer), state.backendProbeTimer = 0)
}

function scheduleBackendVersionProbe() {
  isApiConfigured() && !state.token && (cancelBackendVersionProbe(), state.backendProbeTimer = window.setTimeout(() => {
    state.backendProbeTimer = 0, probeBackendVersion()
  }, 1800))
}
async function probeBackendVersion() {
  if (isApiConfigured()) {
    try {
      const e = await apiRequest("getVersion", {}, !1);
      state.backendVersion = String(e.version || "").trim(), cacheBackendVersion(state.backendVersion), applySessionTimeoutResponse(e)
    } catch {
      state.backendVersion = "", applySessionTimeoutResponse(null)
    }
    renderVersionLabels()
  } else renderVersionLabels()
}

function togglePasswordVisibility() {
  const e = "password" === refs.password.type;
  refs.password.type = e ? "text" : "password", refs.togglePassword.textContent = e ? "Hide" : "Show", refs.togglePassword.setAttribute("aria-label", e ? "Hide password" : "Show password")
}
async function handleLogin(e) {
  e.preventDefault(), refs.loginError.textContent = "";
  const t = refs.username.value.trim(),
    r = refs.password.value;
  if (t && r)
    if (isApiConfigured()) {
      cancelBackendVersionProbe(), setButtonBusy(refs.loginButton, !0, "Signing in…");
      try {
        const e = await apiRequest("login", {
          username: t,
          password: r,
          bootstrap: !0
        }, !1);
        state.token = e.token, state.role = e.role, state.displayName = e.displayName, state.username = e.username, state.backendVersion = String(e.version || state.backendVersion || "").trim(), applySessionTimeoutResponse(e), cacheBackendVersion(state.backendVersion), state.sessionLastHeartbeat = Date.now(), renderVersionLabels(), sessionStorage.setItem("hrSessionToken", state.token), sessionStorage.setItem("hrRole", state.role), sessionStorage.setItem("hrDisplayName", state.displayName), sessionStorage.setItem("hrUsername", state.username), sessionStorage.setItem(SESSION_LAST_ACTIVITY_KEY, String(Date.now())), sessionStorage.setItem(SESSION_TIMEOUT_STORAGE_KEY, String(state.sessionTimeoutMinutes)), refs.rememberUsername.checked ? localStorage.setItem("hrRememberedUsername", t) : localStorage.removeItem("hrRememberedUsername"), refs.password.value = "", showDashboard(), e.bootstrap && Array.isArray(e.bootstrap.employees) ? applyEmployeePayload(e.bootstrap, {
          refreshed: !1,
          announce: !1
        }) : await loadEmployees()
      } catch (e) {
        refs.dashboardView.hidden && (refs.loginError.textContent = friendlyError(e))
      } finally {
        setButtonBusy(refs.loginButton, !1, "Sign in securely"), state.token || scheduleBackendVersionProbe()
      }
    } else refs.loginError.textContent = "Connect the Google Apps Script URL in app.js before signing in."
}
async function restoreSession() {
  showDashboard();
  try {
    await loadEmployees()
  } catch (e) {
    "SESSION_EXPIRED" === e.code && (clearSession(), showLogin(), refs.loginError.textContent = "Your session expired. Please sign in again.")
  }
}

function showDashboard() {
  refs.loginView.hidden = !0, refs.dashboardView.hidden = !1, refs.stickySideTab.hidden = Boolean(state.stickyFocusId), initSidebarState(), refs.changePasswordButton.hidden = !1, refs.displayName.textContent = state.displayName || state.username || "User", refs.roleLabel.textContent = "admin" === state.role ? "Administrator access" : "View-only access", refs.userInitial.textContent = (state.displayName || state.username || "U").charAt(0).toUpperCase(), renderVersionLabels(), updateSessionSecurityText(), applyStickySideTabLayout(), document.querySelectorAll(".admin-only").forEach(e => {
    e.hidden = "admin" !== state.role
  }), "admin" === state.role ? state.directEditEnabled = !0 : (state.directEditEnabled = !1, state.headerEditEnabled = !1, state.inlineEditCode = "", state.headerLabelsDirty = !1), updateDirectEditButton(), updateHeaderEditButtons(), recordSessionActivity(), armSessionIdleTimer();
  try { hrNoticeRender_(); } catch (_) { /* Optional display must not block sign-in. */ }
}

function showLogin() {
  for(const id of ["hrHeaderMenu","hrDirectoryTools","hrQuickFilters","hrSecondaryNav"]){const detail=document.getElementById(id);if(detail)detail.open=false;}
  hrNoticeReset_();
  hrHealthReset_();
  hrAdminReportReset_();
  hrAlertReset_();
  hrWorkReset_();
  hrRegisterReset_();
  hrAttentionReset_();
  if (refs.employeeDetailsDialog && refs.employeeDetailsDialog.open) refs.employeeDetailsDialog.close();
  if (refs.employeeDetailsContent) refs.employeeDetailsContent.textContent = "";
  if (refs.detailsEmployeeName) refs.detailsEmployeeName.textContent = "Employee details";
  if (refs.detailsEmployeeSubtitle) refs.detailsEmployeeSubtitle.textContent = "";
  if (refs.detailsAvatar) refs.detailsAvatar.textContent = "E";
  if (refs.detailsStrengthStatus) refs.detailsStrengthStatus.textContent = "Not set";
  if (refs.detailsPostSensitivity) refs.detailsPostSensitivity.textContent = "Post: Not set";
  state.detailEmployeeCode = "";
  clearTimeout(state.sessionIdleTimer), clearTimeout(state.sessionWarningTimer), clearTimeout(state.sessionHeartbeatTimer), clearSessionWarning(), state.sessionIdleTimer = 0, state.sessionWarningTimer = 0, state.sessionHeartbeatTimer = 0, state.token || clearAuthSessionStorage(), refs.loginView.hidden = !1, refs.dashboardView.hidden = !0, refs.changePasswordButton.hidden = !0, refs.stickyFocusNote.hidden = !0, refs.stickySideTab.hidden = !0, refs.dashboardSidebar.classList.remove("mobile-open"), refs.sidebarBackdrop.hidden = !0, updateSessionSecurityText(), scheduleBackendVersionProbe(), setTimeout(() => refs.username.focus(), 20)
}
async function logout() {
  return performLogout("You have been signed out.")
}
async function performLogout(e) {
  if (state.logoutInProgress) return;
  state.logoutInProgress = !0;
  const t = state.token;
  clearSession(), state.employees = [], state.filtered = [], state.stickyNotes = [], state.namedFilterViews = [], showLogin(), refs.loginError.textContent = e && e.includes("automatically") ? e : "", showToast(e || "You have been signed out."), sendLogoutBeacon(t), state.logoutInProgress = !1
}

function clearSession() {
  clearTimeout(state.sessionIdleTimer), clearTimeout(state.sessionWarningTimer), clearTimeout(state.sessionHeartbeatTimer), clearTimeout(state.stickyNotesLoadTimer), clearTimeout(state.filterViewsLoadTimer), clearSessionWarning(), state.sessionIdleTimer = 0, state.sessionWarningTimer = 0, state.sessionHeartbeatTimer = 0, state.stickyNotesLoadTimer = 0, state.filterViewsLoadTimer = 0, clearAuthSessionStorage();
  try {
    localStorage.removeItem(SESSION_EXIT_MARKER_KEY)
  } catch {}
  state.token = "", state.role = "", state.displayName = "", state.username = "", state.sessionTimeoutMinutes = 5, state.directEditEnabled = !1, state.headerEditEnabled = !1, state.inlineEditCode = "", state.headerLabelsDirty = !1
}
async function loadEmployees(e, t = !0) {
  const token = state.token, sequence = ++hrDirectoryLoadSequence_;
  if (!token) return;
  showLoading(e ? "Refreshing employee records…" : "Loading employee records…");
  try {
    const payload = await apiRequest("getEmployees", { force: Boolean(e) });
    if (token !== state.token || sequence !== hrDirectoryLoadSequence_) return;
    applyEmployeePayload(payload, {
      refreshed: Boolean(e),
      announce: Boolean(e)
    })
  } catch (e) {
    if (["SESSION_CHANGED","SESSION_EXPIRED"].includes(e.code) || token !== state.token || sequence !== hrDirectoryLoadSequence_) return;
    if (t) {
      refs.lastUpdated.textContent = "Retrying data…";
      await new Promise(resolve => setTimeout(resolve, 180));
      if (token === state.token && sequence === hrDirectoryLoadSequence_) return loadEmployees(!0, !1);
      return;
    }
    throw refs.lastUpdated.textContent = "Data load failed", showEmployeeLoadStatus("Employee data could not be loaded", `${friendlyError(e)}${e.code?` (Error: ${e.code})`:""}`, !0), showToast(friendlyError(e), !0), e
  } finally {
    if (token === state.token && sequence === hrDirectoryLoadSequence_) hideLoading();
  }
}

function applyEmployeePayload(e, t = {}) {
  if (!state.token || refs.dashboardView.hidden) return;
  if (!Array.isArray(e && e.employees) || e.employees.some(row => !row || typeof row !== "object" || Array.isArray(row))) throw Object.assign(new Error("The backend response did not contain an employee list."), {
    code: "INVALID_RESPONSE"
  });
  hrReportInvalidate_();
  hrReminderAvailable_=state.role==="admin"&&e.adminReminderAvailable===true;
  hrReminderApply_(hrReminderAvailable_&&e.adminReminderEnabled===true);
  hrPostingAvailable_=state.role==="admin"&&e.postingModuleAvailable===true;
  hrPostingApply_(hrPostingAvailable_&&e.postingModuleEnabled===true);
  hrLayoutAccept_(e.workspaceLayout,e.workspaceLayoutAvailable===true);
  hrNoticeOfficeAccept_(e.noticeboardOffice);
  state.verifiedBackupAvailable = e.verifiedBackupAvailable === true;
  hrBackupCentreVisibility_();
  state.customRegistersAvailable = e.customRegistersAvailable === true;
  hrCustomVisibility_();
  state.personnelReviewAvailable = e.personnelReviewAvailable === true;
  hrReviewApplySettings_(e.personnelReviewSettings||{});
  if(e.workArchiveEnabled!==true||state.role!=="admin")hrPermanentHistoryReset_();
  state.workArchiveEnabled = e.workArchiveEnabled === true;
  state.sanctionedModuleAvailable = e.sanctionedModuleAvailable === true;
  state.sanctionedModuleEnabled = e.sanctionedModuleEnabled === true;
  if(!hrSanctionEnabled_()){hrSanctionRecords_.clear();hrSanctionLoaded_=false;hrSanctionGeneration_++;hrSanctionBusy_=false;}
  hrSanctionVisibility_();
  hrRetirementViewDay_=hrRetirementToday_();
  state.attentionEmployeeLoadedAt = Date.now(), state.employees = e.employees, state.columns = Array.isArray(e.columns) && e.columns.length ? e.columns.map(String) : CORE_COLUMNS.slice(), state.customColumns = Array.isArray(e.customColumns) ? e.customColumns.filter(e => e && e.key).map(e => ({
    key: String(e.key),
    label: String(e.label || e.key)
  })) : [], state.backendVersion = String(e.version || state.backendVersion || "").trim(), applySessionTimeoutResponse(e), cacheBackendVersion(state.backendVersion), renderVersionLabels(), state.columnLabels = Object.assign({}, DEFAULT_COLUMN_LABELS, e.columnLabels || {}), state.headerLabelsDirty = !1, state.page = 1, rebuildEmployeeSearchIndex(), syncDashboardColumnPreference(), populateFilters(), restoreDashboardFilterPreference(), populateFieldFilterColumns(), applyFilters(), refs.lastUpdated.textContent = "Updated " + new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date), state.employees.length ? hideEmployeeLoadStatus() : showEmployeeLoadStatus("No employee records returned", "The backend connected successfully but returned 0 rows. Check that the Employees sheet still contains data below its heading row, then choose Retry loading data.", !1), versionAtLeast(state.backendVersion, CONFIG.REQUIRED_BACKEND_VERSION) || state.backendMismatchNotified || (state.backendMismatchNotified = !0, showToast(`Backend update incomplete${state.backendVersion?` (currently v${state.backendVersion})`:""}. Deploy Code.gs v${CONFIG.REQUIRED_BACKEND_VERSION} as a new version.`, !0)), t.announce && t.refreshed && state.employees.length && showToast("Employee data refreshed."), scheduleStickyNotesLoad(), scheduleFilterViewsLoad(), scheduleLeftPanelCountsLoad();
  try { hrAlertAccept_({group:"employee",token:state.token,sequence:++hrAlertSequence_},e); } catch (_) { /* Alerts cannot prevent directory rendering. */ }
}

function rebuildEmployeeSearchIndex() {
  state.employeeSearchIndex = new WeakMap, state.employees.forEach(e => {
    const t = state.columns.map(t => t==="Strength Status"?strengthStatus(e):e[t] || "").concat(strengthStatus(e), sensitivityStatus(e)).join(" ").toLocaleLowerCase();
    state.employeeSearchIndex.set(e, t)
  })
}

function scheduleStickyNotesLoad() {
  clearTimeout(state.stickyNotesLoadTimer), state.stickyNotesLoadTimer = window.setTimeout(() => {
    state.stickyNotesLoadTimer = 0, loadStickyNotes().catch(() => {})
  }, 240)
}

function showEmployeeLoadStatus(e, t, r) {
  refs.dataLoadStatus.hidden = !1, refs.dataLoadStatus.classList.toggle("error", Boolean(r)), refs.dataLoadStatusTitle.textContent = e, refs.dataLoadStatusMessage.textContent = t
}

function hideEmployeeLoadStatus() {
  refs.dataLoadStatus.hidden = !0, refs.dataLoadStatus.classList.remove("error"), refs.dataLoadStatusTitle.textContent = "Employee data status", refs.dataLoadStatusMessage.textContent = ""
}

function buildTableHeader() {
  refs.tableHead.innerHTML = "", visibleTableColumns().concat("Actions").forEach(e => {
    const t = document.createElement("th");
    if (t.dataset.columnKey = e, "Actions" === e) t.className = "admin-column", t.hidden = "admin" !== state.role, t.textContent = state.directEditEnabled ? "Edit / Actions" : "Actions";
    else if (state.headerEditEnabled && "admin" === state.role) {
      t.className = "direct-edit-header";
      const r = document.createElement("input");
      r.className = "header-edit-input", r.type = "text", r.maxLength = 60, r.required = !0, r.value = columnLabel(e), r.dataset.headerKey = e, r.setAttribute("aria-label", `Visible header name for ${e}`), r.title = `Edit the visible name for ${e}. The protected data key will remain unchanged.`, t.appendChild(r)
    } else {
      const r = document.createElement("span");
      r.className = "column-sort-label", r.textContent = columnLabel(e);
      const s = document.createElement("span"),
        o = state.sortColumn === e;
      s.className = "column-sort-arrow" + (o ? " active" : ""), s.textContent = o ? "asc" === state.sortDirection ? "↑" : "↓" : "↕", s.setAttribute("aria-hidden", "true"), t.append(r, s), t.classList.add("sortable-header"), t.tabIndex = 0, t.setAttribute("role", "button"), t.setAttribute("aria-sort", o ? "asc" === state.sortDirection ? "ascending" : "descending" : "none"), t.setAttribute("aria-label", `${columnLabel(e)}. ${o?`Currently ${"asc"===state.sortDirection?"ascending":"descending"}. Activate to reverse order.`:"Activate to sort."}`), t.title = o ? `Sorted ${"asc"===state.sortDirection?"ascending":"descending"}. Click to reverse order.` : "Sort by " + columnLabel(e), t.addEventListener("click", () => sortBy(e)), t.addEventListener("keydown", t => {
        "Enter" === t.key && sortBy(e)
      })
    }
    const r = columnVisualClass(e);
    r && t.classList.add(r), isLongDashboardTextColumn(e) && t.classList.add("long-text-dashboard-column"), "Actions" !== e && refs.dashboardView.dataset.directoryFit!=="true" && addColumnResizeHandle(t, e), refs.tableHead.appendChild(t)
  }), updateResetColumnWidthsButton()
}

function readSavedColumnWidths() {
  try {
    const e = JSON.parse(localStorage.getItem(COLUMN_WIDTH_STORAGE_KEY) || "{}");
    return !e || "object" != typeof e || Array.isArray(e) ? {} : Object.fromEntries(Object.entries(e).filter(([, e]) => Number.isFinite(Number(e))))
  } catch {
    return {}
  }
}

function saveColumnWidth(e, t) {
  const r = readSavedColumnWidths();
  r[e] = Math.round(t), localStorage.setItem(COLUMN_WIDTH_STORAGE_KEY, JSON.stringify(r)), updateResetColumnWidthsButton()
}

function setColumnWidth(e, t) {
  const r = Math.max(48, Math.min(480, Math.round(Number(t) || 48)));
  return refs.employeeTable.querySelectorAll("[data-column-key]").forEach(t => {
    t.dataset.columnKey === e && (t.style.width = `${r}px`, t.style.minWidth = `${r}px`, t.style.maxWidth = `${r}px`)
  }), "Sl No." === e && refs.employeeTable.classList.contains("has-frozen-serial") && refs.employeeTable.style.setProperty("--frozen-name-left", `${r}px`), r
}

function applySavedColumnWidths() {
  refs.employeeTable.style.removeProperty("--frozen-name-left");
  const e = readSavedColumnWidths();
  if(refs.dashboardView.dataset.directoryFit!=="true")Object.entries(e).forEach(([e, t]) => setColumnWidth(e, t));
  updateResetColumnWidthsButton()
}

function addColumnResizeHandle(e, t) {
  e.classList.add("resizable-column-header");
  const r = document.createElement("span");
  r.className = "column-resize-handle", r.dataset.resizeColumn = t, r.tabIndex = 0, r.setAttribute("role", "separator"), r.setAttribute("aria-orientation", "vertical"), r.setAttribute("aria-label", `Resize ${columnLabel(t)} column`), r.title = "Drag to resize. Use Left/Right arrow for fine adjustment. Double-click to reset this column.", r.addEventListener("pointerdown", startColumnResize), r.addEventListener("keydown", resizeColumnWithKeyboard), r.addEventListener("click", e => e.stopPropagation()), r.addEventListener("dblclick", e => {
    e.preventDefault(), e.stopPropagation(), resetOneColumnWidth(t)
  }), e.appendChild(r)
}

function startColumnResize(e) {
  if (0 !== e.button && "touch" !== e.pointerType) return;
  e.preventDefault(), e.stopPropagation();
  const t = e.currentTarget,
    r = t.closest("th"),
    s = t.dataset.resizeColumn,
    o = e.clientX,
    i = r.getBoundingClientRect().width;
  let n = i;
  document.body.classList.add("resizing-column");
  const a = e => {
      e.preventDefault(), n = setColumnWidth(s, i + e.clientX - o)
    },
    l = () => {
      document.removeEventListener("pointermove", a), document.removeEventListener("pointerup", l), document.removeEventListener("pointercancel", l), document.body.classList.remove("resizing-column"), saveColumnWidth(s, n), showToast(`${columnLabel(s)} width saved.`)
    };
  document.addEventListener("pointermove", a, {
    passive: !1
  }), document.addEventListener("pointerup", l, {
    once: !0
  }), document.addEventListener("pointercancel", l, {
    once: !0
  })
}

function resizeColumnWithKeyboard(e) {
  if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
  e.preventDefault(), e.stopPropagation();
  const t = e.currentTarget.dataset.resizeColumn,
    r = e.currentTarget.closest("th"),
    s = e.shiftKey ? 25 : 10,
    o = "ArrowRight" === e.key ? 1 : -1;
  saveColumnWidth(t, setColumnWidth(t, r.getBoundingClientRect().width + o * s))
}

function resetOneColumnWidth(e) {
  const t = readSavedColumnWidths();
  delete t[e], localStorage.setItem(COLUMN_WIDTH_STORAGE_KEY, JSON.stringify(t)), renderTable(), showToast(`${columnLabel(e)} width reset.`)
}

function resetAllColumnWidths() {
  localStorage.removeItem(COLUMN_WIDTH_STORAGE_KEY), refs.employeeTable.style.removeProperty("--frozen-name-left"), renderTable(), showToast("Original dashboard column widths restored.")
}

function updateResetColumnWidthsButton() {
  refs.resetColumnWidthsButton && (refs.resetColumnWidthsButton.disabled = 0 === Object.keys(readSavedColumnWidths()).length)
}

function setupReportColumnResizeHandles() {
  refs.reportTableHead && refs.reportTableHead.querySelectorAll("th[data-report-column-key]").forEach(e => {
    e.classList.add("resizable-column-header");
    const t = e.dataset.reportColumnKey,
      r = document.createElement("span");
    r.className = "column-resize-handle", r.dataset.resizeReportColumn = t, r.tabIndex = 0, r.setAttribute("role", "separator"), r.setAttribute("aria-orientation", "vertical"), r.setAttribute("aria-label", `Resize ${columnLabel(t)} print column`), r.title = "Drag to adjust this column's width for the printed report. Use Left/Right arrow for fine adjustment. Double-click to reset.", r.addEventListener("pointerdown", startReportColumnResize), r.addEventListener("keydown", resizeReportColumnWithKeyboard), r.addEventListener("click", e => e.stopPropagation()), r.addEventListener("dblclick", e => {
      e.preventDefault(), e.stopPropagation(), resetOneReportColumnWidth(t)
    }), e.appendChild(r)
  })
}

function startReportColumnResize(e) {
  if (0 !== e.button && "touch" !== e.pointerType) return;
  e.preventDefault(), e.stopPropagation();
  const t = e.currentTarget,
    r = t.closest("th"),
    s = t.dataset.resizeReportColumn,
    o = e.clientX,
    i = r.getBoundingClientRect().width;
  let n = i;
  document.body.classList.add("resizing-column");
  const a = e => {
      e.preventDefault(), n = setReportColumnWidth(s, i + e.clientX - o)
    },
    l = () => {
      document.removeEventListener("pointermove", a), document.removeEventListener("pointerup", l), document.removeEventListener("pointercancel", l), document.body.classList.remove("resizing-column"), saveReportColumnWidth(s, n), showToast(`${columnLabel(s)} print width saved.`)
    };
  document.addEventListener("pointermove", a, {
    passive: !1
  }), document.addEventListener("pointerup", l, {
    once: !0
  }), document.addEventListener("pointercancel", l, {
    once: !0
  })
}

function resizeReportColumnWithKeyboard(e) {
  if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
  e.preventDefault(), e.stopPropagation();
  const t = e.currentTarget.dataset.resizeReportColumn,
    r = e.currentTarget.closest("th"),
    s = e.shiftKey ? 25 : 10,
    o = "ArrowRight" === e.key ? 1 : -1;
  saveReportColumnWidth(t, setReportColumnWidth(t, r.getBoundingClientRect().width + o * s))
}

function readSavedReportColumnWidths() {
  try {
    const e = JSON.parse(localStorage.getItem(REPORT_COLUMN_WIDTH_STORAGE_KEY) || "{}");
    return !e || "object" != typeof e || Array.isArray(e) ? {} : Object.fromEntries(Object.entries(e).filter(([, e]) => Number.isFinite(Number(e))))
  } catch {
    return {}
  }
}

function saveReportColumnWidth(e, t) {
  const r = readSavedReportColumnWidths();
  r[e] = Math.round(t), localStorage.setItem(REPORT_COLUMN_WIDTH_STORAGE_KEY, JSON.stringify(r)), updateResetReportColumnWidthsButton()
}

function setReportColumnWidth(e, t) {
  const r = Math.max(40, Math.min(480, Math.round(Number(t) || 40)));
  return refs.reportTable && refs.reportTable.querySelectorAll('[data-report-column-key]').forEach(t => {
    t.dataset.reportColumnKey === e && (t.style.width = `${r}px`, t.style.minWidth = `${r}px`, t.style.maxWidth = `${r}px`)
  }), r
}

function applySavedReportColumnWidths() {
  const e = readSavedReportColumnWidths();
  Object.entries(e).forEach(([e, t]) => setReportColumnWidth(e, t)), updateResetReportColumnWidthsButton()
}

function resetOneReportColumnWidth(e) {
  const t = readSavedReportColumnWidths();
  delete t[e], localStorage.setItem(REPORT_COLUMN_WIDTH_STORAGE_KEY, JSON.stringify(t)), generateReport(), showToast(`${columnLabel(e)} print width reset.`)
}

function resetAllReportColumnWidths() {
  localStorage.removeItem(REPORT_COLUMN_WIDTH_STORAGE_KEY), generateReport(), showToast("Original print column widths restored.")
}

function updateResetReportColumnWidthsButton() {
  refs.resetReportColumnWidthsButton && (refs.resetReportColumnWidthsButton.disabled = 0 === Object.keys(readSavedReportColumnWidths()).length)
}

function readReportHeaderFooterPrefs() {
  try {
    const e = JSON.parse(localStorage.getItem(REPORT_HEADER_FOOTER_STORAGE_KEY) || "{}");
    return {
      headerNote: "string" == typeof e.headerNote ? e.headerNote.slice(0, 140) : "",
      footerNote: "string" == typeof e.footerNote ? e.footerNote.slice(0, 140) : "",
      signatures: Boolean(e.signatures),
      repeat: !1 !== e.repeat,
      showHeading: !1 !== e.showHeading
    }
  } catch {
    return {
      headerNote: "",
      footerNote: "",
      signatures: !1,
      repeat: !0,
      showHeading: !0
    }
  }
}

function saveReportHeaderFooterPrefs() {
  try {
    localStorage.setItem(REPORT_HEADER_FOOTER_STORAGE_KEY, JSON.stringify({
      headerNote: refs.reportHeaderNote.value.trim().slice(0, 140),
      footerNote: refs.reportFooterNote.value.trim().slice(0, 140),
      signatures: refs.reportFooterSignatures.checked,
      repeat: refs.reportFooterRepeat.checked,
      showHeading: refs.reportShowHeading.checked
    }))
  } catch {}
}

function initReportHeaderFooterFields() {
  if (!refs.reportHeaderNote) return;
  const e = readReportHeaderFooterPrefs();
  refs.reportHeaderNote.value = e.headerNote, refs.reportFooterNote.value = e.footerNote, refs.reportFooterSignatures.checked = e.signatures, refs.reportFooterRepeat.checked = e.repeat, refs.reportShowHeading.checked = e.showHeading, updateReportHeaderFooterDisplay()
}

function updateReportHeaderFooterDisplay() {
  if (!refs.reportHeaderNote) return;
  const e = refs.reportHeaderNote.value.trim(),
    t = refs.reportFooterNote.value.trim(),
    r = refs.reportFooterSignatures.checked,
    s = refs.reportFooterRepeat.checked,
    i = refs.reportShowHeading.checked;
  refs.reportHeaderNoteDisplay.hidden = !e, refs.reportHeaderNoteDisplay.textContent = e, refs.reportFooterNoteDisplay.hidden = !t, refs.reportFooterNoteDisplay.textContent = t, refs.reportSignatureBlock.hidden = !r, refs.reportPrintHeading.hidden = !i;
  const o = Boolean(e) || Boolean(t) || r;
  refs.reportPrintFooter.hidden = !o, refs.reportPrintFooter.classList.toggle("report-footer-repeat", s), saveReportHeaderFooterPrefs(), refs.reportOrientationLandscape && applyPrintOrientation()
}

function readReportOrientationPref() {
  try {
    const e = localStorage.getItem(REPORT_ORIENTATION_STORAGE_KEY);
    return "portrait" === e ? "portrait" : "landscape"
  } catch {
    return "landscape"
  }
}

function saveReportOrientationPref(e) {
  try {
    localStorage.setItem(REPORT_ORIENTATION_STORAGE_KEY, e)
  } catch {}
}

function currentReportOrientation() {
  return refs.reportOrientationPortrait && refs.reportOrientationPortrait.checked ? "portrait" : "landscape"
}

function applyPrintOrientation() {
  const e = currentReportOrientation(),
    t = readReportPageSizePref(),
    r = Boolean(refs.reportPrintFooter && !refs.reportPrintFooter.hidden && refs.reportFooterRepeat && refs.reportFooterRepeat.checked),
    s = r ? "10mm 10mm 24mm 10mm" : "10mm";
  let o = document.getElementById("printOrientationStyle");
  o || (o = document.createElement("style"), o.id = "printOrientationStyle", document.head.appendChild(o)), o.textContent = `@media print{@page{size:${t} ${e};margin:${s}}}`
}

function readReportPageSizePref() {
  try {
    const e = localStorage.getItem(REPORT_PAGE_SIZE_STORAGE_KEY);
    return ["A4", "Letter", "Legal"].includes(e) ? e : "A4"
  } catch {
    return "A4"
  }
}

function saveReportPageSizePref(e) {
  try {
    localStorage.setItem(REPORT_PAGE_SIZE_STORAGE_KEY, e)
  } catch {}
}

function handleReportPageSizeChange() {
  saveReportPageSizePref(refs.reportPageSize.value), applyPrintOrientation()
}

function handleReportOrientationChange() {
  saveReportOrientationPref(currentReportOrientation()), applyPrintOrientation()
}

function initReportOrientationField() {
  if (!refs.reportOrientationLandscape) return;
  const e = readReportOrientationPref();
  refs.reportOrientationLandscape.checked = "landscape" === e, refs.reportOrientationPortrait.checked = "portrait" === e, refs.reportPageSize && (refs.reportPageSize.value = readReportPageSizePref()), applyPrintOrientation()
}

function readReportAlignmentPref() {
  try {
    const e = localStorage.getItem(REPORT_ALIGNMENT_STORAGE_KEY);
    return ["left", "center", "right"].includes(e) ? e : "auto"
  } catch {
    return "auto"
  }
}

function saveReportAlignmentPref(e) {
  try {
    localStorage.setItem(REPORT_ALIGNMENT_STORAGE_KEY, e)
  } catch {}
}

function applyReportAlignment() {
  refs.reportTable && refs.reportColumnAlignment && (refs.reportTable.classList.remove("align-left", "align-center", "align-right"), "auto" !== refs.reportColumnAlignment.value && refs.reportTable.classList.add(`align-${refs.reportColumnAlignment.value}`))
}

function handleReportAlignmentChange() {
  saveReportAlignmentPref(refs.reportColumnAlignment.value), applyReportAlignment()
}

function initReportAlignmentField() {
  if (!refs.reportColumnAlignment) return;
  refs.reportColumnAlignment.value = readReportAlignmentPref(), applyReportAlignment()
}

function columnVisualClass(e) {
  const t = String(e || "").toLocaleLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  "Actions" === e || String(columnLabel(e) || "").toLocaleLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  return "employee name" === t ? "employee-name-column" : ""
}

function isLongDashboardTextColumn(e) {
  const t = String(e || "").toLocaleLowerCase().replace(/[^a-z0-9]+/g, " ").trim(),
    r = String(columnLabel(e) || "").toLocaleLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  return "remark admn" === t || "remark admn" === r || "remarks administration" === r || t.includes("pending work") || r.includes("pending work")
}

function visibleTableColumns() {
  const e = state.dashboardColumns.filter(e => state.columns.includes(e)),
    t = state.columns.filter(e => !isCompletedWorkHistoryColumn(e));
  return frozenColumnsFirst(e.length ? e : t)
}

function frozenColumnsFirst(e) {
  const t = ["Sl No.", "Employee Name"].filter(t => e.includes(t));
  return t.concat(e.filter(e => !t.includes(e)))
}

function readDashboardColumnPreference() {
  try {
    const e = JSON.parse(localStorage.getItem("hrDashboardColumns") || "[]");
    return Array.isArray(e) ? e.map(String) : []
  } catch {
    return []
  }
}

function saveDashboardColumnPreference() {
  try {
    localStorage.setItem("hrDashboardColumns", JSON.stringify(state.dashboardColumns))
  } catch {}
}

function readSavedManualOrders() {
  try {
    const e = JSON.parse(localStorage.getItem("hrDashboardSavedOrders") || "{}");
    return !e || "object" != typeof e || Array.isArray(e) ? {} : Object.fromEntries(Object.entries(e).filter(([, e]) => e && Array.isArray(e.codes)).map(([e, t]) => [e, {
      codes: t.codes.map(String).filter(Boolean),
      savedAt: Number(t.savedAt) || 0
    }]))
  } catch {
    return {}
  }
}

function normalizeFilterViewFromServer(e) {
  return {
    id: String(e && e.id || ""),
    name: String(e && e.name || "").trim().slice(0, 60),
    filters: e && e.filters && "object" == typeof e.filters ? e.filters : {},
    columns: Array.isArray(e && e.columns) ? e.columns.map(String) : [],
    rowOrder: Array.isArray(e && e.rowOrder) ? e.rowOrder.map(String) : [],
    savedAt: Date.parse(e && (e.updatedAt || e.createdAt) || "") || 0
  }
}

function scheduleFilterViewsLoad() {
  clearTimeout(state.filterViewsLoadTimer), state.filterViewsLoadTimer = window.setTimeout(() => {
    state.filterViewsLoadTimer = 0, loadFilterViews().catch(() => {})
  }, 240)
}

async function loadFilterViews() {
  if (!state.token) return;
  const e = await apiRequest("getFilterViews", {});
  state.namedFilterViews = Array.isArray(e.views) ? e.views.map(normalizeFilterViewFromServer) : [], renderNamedFilterViews()
}

function persistSavedManualOrders() {
  try {
    return localStorage.setItem("hrDashboardSavedOrders", JSON.stringify(state.savedManualOrders)), !0
  } catch {
    return !1
  }
}

function readDashboardFilterPreference() {
  try {
    const e = JSON.parse(localStorage.getItem("hrDashboardFilters") || "{}");
    return {
      search: String(e.search || "").slice(0, 250),
      group: String(e.group || ""),
      category: String(e.category || ""),
      status: String(e.status || ""),
      sensitivity: String(e.sensitivity || ""),
      sortColumn: String(e.sortColumn || "Sl No."),
      sortDirection: "desc" === e.sortDirection ? "desc" : "asc",
      displayColumns: Array.isArray(e.displayColumns) ? e.displayColumns.map(String) : [],
      fieldColumns: Array.isArray(e.fieldColumns) ? e.fieldColumns.map(String) : [],
      columnRules: Array.isArray(e.columnRules) ? e.columnRules.map(e => ({
        column: String(e && e.column || ""),
        operator: String(e && e.operator || "contains"),
        value: String(e && e.value || "").slice(0, 500)
      })) : []
    }
  } catch {
    return {
      search: "",
      group: "",
      category: "",
      status: "",
      sensitivity: "",
      sortColumn: "Sl No.",
      sortDirection: "asc",
      displayColumns: [],
      fieldColumns: [],
      columnRules: []
    }
  }
}

function saveDashboardFilterPreference() {
  if (refs.globalSearch) {
    state.dashboardFilterPreference = {
      search: refs.globalSearch.value.trim(),
      group: refs.groupFilter.value,
      category: refs.categoryFilter.value,
      status: refs.statusFilter.value,
      sensitivity: refs.sensitivityFilter.value,
      sortColumn: state.columns.includes(state.sortColumn) ? state.sortColumn : "Sl No.",
      sortDirection: "desc" === state.sortDirection ? "desc" : "asc",
      displayColumns: state.filterDisplayColumns.filter(e => state.columns.includes(e)),
      fieldColumns: state.fieldFilterColumns.filter(e => state.columns.includes(e)),
      columnRules: normalizeColumnFilterRules(state.columnFilterRules)
    };
    try {
      localStorage.setItem("hrDashboardFilters", JSON.stringify(state.dashboardFilterPreference))
    } catch {}
    updateChooseFiltersButton()
  }
}

function restoreDashboardFilterPreference() {
  const e = state.dashboardFilterPreference || readDashboardFilterPreference();
  refs.globalSearch.value = e.search || "", setSavedSelectValue(refs.groupFilter, e.group), setSavedSelectValue(refs.categoryFilter, e.category), setSavedSelectValue(refs.statusFilter, e.status), setSavedSelectValue(refs.sensitivityFilter, e.sensitivity), state.sortColumn = state.columns.includes(e.sortColumn) ? e.sortColumn : "Sl No.", state.sortDirection = "desc" === e.sortDirection ? "desc" : "asc";
  let t = (e.displayColumns || []).filter((e, t, r) => state.columns.includes(e) && r.indexOf(e) === t),
    r = (e.fieldColumns || []).filter((e, t, r) => state.columns.includes(e) && r.indexOf(e) === t),
    s = normalizeColumnFilterRules(e.columnRules);
  const o = s.filter(e => "show-all" === e.operator).map(e => e.column);
  s = s.filter(e => "show-all" !== e.operator), t = t.concat(o).filter((e, t, r) => state.columns.includes(e) && r.indexOf(e) === t);
  const i = state.columns.filter(e => isPendingWorkColumn(e) && !state.employees.some(t => employeeColumnFilterValue(t, e))),
    n = r.concat(s.filter(e => "filled" === e.operator).map(e => e.column)).filter((e, t, r) => i.includes(e) && r.indexOf(e) === t);
  n.length && (t = t.concat(n).filter((e, t, r) => r.indexOf(e) === t), r = r.filter(e => !n.includes(e)), s = s.filter(e => !(n.includes(e.column) && "filled" === e.operator))), state.filterDisplayColumns = [], state.fieldFilterColumns = [], state.columnFilterRules = s, updateChooseFiltersButton()
}

function isPendingWorkColumn(e) {
  const t = String(e || "").toLocaleLowerCase().replace(/[^a-z0-9]+/g, " ").trim(),
    r = String(columnLabel(e) || "").toLocaleLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  return t.includes("pending work") || r.includes("pending work")
}

function isCompletedWorkHistoryColumn(e) {
  const t = String(e || "").toLocaleLowerCase().replace(/[^a-z0-9]+/g, " ").trim(),
    r = String(columnLabel(e) || "").toLocaleLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  return "completed work history" === t || "completed work history" === r
}

function pendingWorkColumnKey() {
  return state.columns.find(e => isPendingWorkColumn(e)) || ""
}

function completedWorkHistoryColumnKey() {
  return state.columns.find(e => isCompletedWorkHistoryColumn(e)) || ""
}

function setSavedSelectValue(e, t) {
  const r = String(t || "");
  e.value = [...e.options].some(e => e.value === r) ? r : ""
}

function syncDashboardColumnPreference() {
  const e = state.dashboardColumns.filter((e, t, r) => state.columns.includes(e) && r.indexOf(e) === t),
    t = state.columns.filter(e => !isCompletedWorkHistoryColumn(e));
  state.dashboardColumns = e.length ? e : t, updateChooseColumnsButton()
}

function isDashboardColumnCustomized() {
  const e = visibleTableColumns();
  return !hasFocusedColumnFilter() && (e.length !== state.columns.length || e.some((e, t) => e !== state.columns[t]))
}

function updateChooseColumnsButton() {
  if (!refs.chooseColumnsButton) return;
  const e = state.dashboardColumns.filter(e => state.columns.includes(e)).length;
  setTwoLineActionLabel(refs.chooseColumnsButton, "Choose", e === state.columns.length ? "columns · All" : `columns · ${e}`)
}

function openDashboardColumnChooser() {
  syncDashboardColumnPreference(), renderDashboardColumnChooser(), refs.columnViewDialog.showModal()
}

function renderDashboardColumnChooser() {
  const e = new Set(state.dashboardColumns),
    t = frozenColumnsFirst(state.dashboardColumns.filter(e => state.columns.includes(e)).concat(state.columns.filter(t => !e.has(t))));
  refs.columnViewList.innerHTML = t.map((t, r) => `\n    <div class="column-view-item" data-dashboard-column="${escapeAttribute(t)}">\n      <label><input type="checkbox"${e.has(t)?" checked":""}><span>${escapeHtml(columnLabel(t))}</span></label>\n      <div class="column-order-actions"><button class="column-first-button" type="button" data-column-move="front" aria-label="Place ${escapeAttribute(columnLabel(t))} as the first data column">First</button><button type="button" data-column-move="up" aria-label="Move ${escapeAttribute(columnLabel(t))} up">↑</button><button type="button" data-column-move="down" aria-label="Move ${escapeAttribute(columnLabel(t))} down">↓</button></div>\n    </div>\n  `).join(""), refreshDashboardColumnOrderButtons(), updateDashboardColumnCount()
}

function handleDashboardColumnOrder(e) {
  const t = e.target.closest("[data-column-move]");
  if (!t) return;
  const r = t.closest("[data-dashboard-column]");
  if ("front" === t.dataset.columnMove) {
    const e = [...refs.columnViewList.children].filter(e => ["Sl No.", "Employee Name"].includes(e.dataset.dashboardColumn)).length,
      t = refs.columnViewList.children[e];
    return t !== r && refs.columnViewList.insertBefore(r, t || null), void refreshDashboardColumnOrderButtons()
  }
  const s = "up" === t.dataset.columnMove ? r.previousElementSibling : r.nextElementSibling;
  s && ("up" === t.dataset.columnMove ? refs.columnViewList.insertBefore(r, s) : refs.columnViewList.insertBefore(s, r), refreshDashboardColumnOrderButtons())
}

function refreshDashboardColumnOrderButtons() {
  const e = [...refs.columnViewList.querySelectorAll("[data-dashboard-column]")],
    t = new Set(["Sl No.", "Employee Name"]),
    r = e.filter(e => t.has(e.dataset.dashboardColumn)).length;
  e.forEach((s, o) => {
    const i = t.has(s.dataset.dashboardColumn);
    s.classList.toggle("fixed-column-order", i), s.querySelector('[data-column-move="front"]').disabled = i || o === r, s.querySelector('[data-column-move="up"]').disabled = i || o <= r, s.querySelector('[data-column-move="down"]').disabled = i || o === e.length - 1
  })
}

function selectedDashboardColumnsFromChooser() {
  return [...refs.columnViewList.querySelectorAll("[data-dashboard-column]")].filter(e => e.querySelector('input[type="checkbox"]').checked).map(e => e.dataset.dashboardColumn)
}

function updateDashboardColumnCount() {
  const e = selectedDashboardColumnsFromChooser().length;
  refs.columnViewCount.textContent = e === state.columns.length ? "All columns selected" : `${e} of ${state.columns.length} columns selected`
}

function applyDashboardColumnView() {
  const e = selectedDashboardColumnsFromChooser();
  e.length ? (state.dashboardColumns = frozenColumnsFirst(e), saveDashboardColumnPreference(), updateChooseColumnsButton(), state.inlineEditCode = "", state.page = 1, refs.columnViewDialog.close(), renderTable(), showToast(`Dashboard now shows ${e.length} selected column${1===e.length?"":"s"}.`)) : showToast("Select at least one dashboard column.", !0)
}

function restoreAllDashboardColumns() {
  state.dashboardColumns = state.columns.slice(), saveDashboardColumnPreference(), updateChooseColumnsButton(), state.inlineEditCode = "", state.page = 1, refs.columnViewDialog.close(), renderTable(), showToast("All dashboard columns restored.")
}

function dashboardFilterValues(e) {
  const t = e || {};
  return {
    search: String(t.search || "").trim().slice(0, 250),
    group: String(t.group || ""),
    category: String(t.category || ""),
    status: String(t.status || ""),
    sensitivity: String(t.sensitivity || ""),
    sortColumn: state.columns.includes(String(t.sortColumn || "")) ? String(t.sortColumn) : "Sl No.",
    sortDirection: "desc" === t.sortDirection ? "desc" : "asc",
    displayColumns: Array.isArray(t.displayColumns) ? t.displayColumns.filter((e, t, r) => state.columns.includes(e) && r.indexOf(e) === t) : [],
    fieldColumns: Array.isArray(t.fieldColumns) ? t.fieldColumns.filter((e, t, r) => state.columns.includes(e) && r.indexOf(e) === t) : [],
    columnRules: normalizeColumnFilterRules(t.columnRules)
  }
}

function normalizeColumnFilterRules(e) {
  const t = new Set(COLUMN_FILTER_OPERATORS.map(e => e.value));
  return Array.isArray(e) ? e.map(e => {
    const r = String(e && e.column || ""),
      s = String(e && e.operator || ""),
      o = "show-all" === s ? "show-all" : t.has(s) ? s : "contains",
      i = String(e && e.value || "").trim().slice(0, 500);
    return !state.columns.includes(r) || columnFilterNeedsValue(o) && !i ? null : {
      column: r,
      operator: o,
      value: i
    }
  }).filter(Boolean) : []
}

function columnFilterNeedsValue(e) {
  return !["show-all", "filled", "blank"].includes(e)
}

function columnFilterOperatorLabel(e) {
  const t = COLUMN_FILTER_OPERATORS.find(t => t.value === e);
  return t ? t.label : "Contains"
}

function currentDashboardFilterValues() {
  return dashboardFilterValues({
    search: refs.globalSearch.value,
    group: refs.groupFilter.value,
    category: refs.categoryFilter.value,
    status: refs.statusFilter.value,
    sensitivity: refs.sensitivityFilter.value,
    sortColumn: state.sortColumn,
    sortDirection: state.sortDirection,
    displayColumns: [],
    fieldColumns: [],
    columnRules: state.columnFilterRules
  })
}

function dashboardFilterCount(e) {
  const t = dashboardFilterValues(e);
  return [t.search, t.group, t.category, t.status, t.sensitivity].filter(Boolean).length + t.displayColumns.length + t.fieldColumns.length + t.columnRules.length
}

function hasActiveDashboardFilter() {
  return dashboardFilterCount(currentDashboardFilterValues()) > 0
}

function currentManualOrderKey() {
  const e = currentDashboardFilterValues();
  return JSON.stringify({
    search: e.search.toLocaleLowerCase(),
    group: e.group,
    category: e.category,
    status: e.status,
    sensitivity: e.sensitivity,
    sortColumn: e.sortColumn,
    sortDirection: e.sortDirection,
    columnRules: e.columnRules
  })
}

function currentSavedManualOrder() {
  if (!hasActiveDashboardFilter()) return null;
  const e = state.savedManualOrders[currentManualOrderKey()];
  return e && Array.isArray(e.codes) ? e : null
}

function applySavedManualOrder() {
  const e = currentSavedManualOrder();
  if (!e || !e.codes.length) return !1;
  const t = new Map(e.codes.map((e, t) => [String(e), t]));
  return state.filtered.sort((e, r) => {
    const s = String(e["Employee Code"] || ""),
      o = String(r["Employee Code"] || "");
    return (t.has(s) ? t.get(s) : Number.MAX_SAFE_INTEGER) - (t.has(o) ? t.get(o) : Number.MAX_SAFE_INTEGER)
  }), state.manualOrderActive = !0, state.savedOrderRestored = !0, !0
}

function saveManualFilteredOrder() {
  if ("admin" !== state.role || !hasActiveDashboardFilter() || state.filtered.length < 2) return void showToast("First apply a filter containing at least two employees, then arrange and save the order.", !0);
  const e = currentManualOrderKey(),
    t = state.savedManualOrders;
  if (state.savedManualOrders = Object.assign({}, state.savedManualOrders), state.savedManualOrders[e] = {
      codes: state.filtered.map(e => String(e["Employee Code"] || "")).filter(Boolean),
      savedAt: Date.now()
    }, state.savedManualOrders = Object.fromEntries(Object.entries(state.savedManualOrders).sort(([, e], [, t]) => (Number(t.savedAt) || 0) - (Number(e.savedAt) || 0)).slice(0, 25)), !persistSavedManualOrders()) return state.savedManualOrders = t, void showToast("The order could not be saved in this browser. Check whether browser storage is allowed.", !0);
  state.manualOrderActive = !0, state.savedOrderRestored = !0, renderTable(), showToast("This filter and employee order are saved. They will be restored automatically next time.")
}

function resetManualFilteredOrder() {
  if (!hasActiveDashboardFilter()) return;
  const e = currentManualOrderKey();
  state.savedManualOrders[e] && (delete state.savedManualOrders[e], persistSavedManualOrders(), state.manualOrderActive = !1, state.savedOrderRestored = !1, sortEmployees(), renderTable(), showToast("The saved order for this filter was removed. Automatic column sorting is restored."))
}

function updateSaveOrderButtons() {
  if (!refs.saveOrderButton || !refs.resetOrderButton) return;
  const e = hasActiveDashboardFilter(),
    t = Boolean(currentSavedManualOrder());
  refs.saveOrderButton.hidden = "admin" !== state.role || !e, refs.saveOrderButton.disabled = state.filtered.length < 2, refs.saveOrderButton.textContent = t && state.savedOrderRestored ? "Order saved ✓" : "Save order", refs.saveOrderButton.classList.toggle("active", t && state.savedOrderRestored), refs.resetOrderButton.hidden = "admin" !== state.role || !t;
  const r = t && state.savedOrderRestored;
  setTwoLineActionLabel(refs.printFilteredButton, "Print", r ? "saved filter" : "filtered list"), refs.printFilteredButton.title = r ? "Print the current saved filter in its restored employee order" : "Print the employees currently shown by the dashboard filter", refs.printFilteredButton.classList.toggle("saved-order-print", r)
}

function updateChooseFiltersButton() {
  if (!refs.chooseFiltersButton || !refs.globalSearch) return;
  const e = dashboardFilterCount(currentDashboardFilterValues());
  setTwoLineActionLabel(refs.chooseFiltersButton, e ? "Filters" : "Filter", e ? `active · ${e}` : "dashboard"), refs.chooseFiltersButton.classList.toggle("active", e > 0)
}

function copySelectOptions(e, t, r) {
  t.innerHTML = [...e.options].map(e => `<option value="${escapeAttribute(e.value)}">${escapeHtml(e.textContent)}</option>`).join(""), setSavedSelectValue(t, r)
}

function openDashboardFilterChooser(e = {}) {
  const t = Boolean(e && e.showSavedViews),
    r = currentDashboardFilterValues();
  loadFilterViews().catch(() => {}), showFilterViewError(""), refs.filterViewSearch.value = r.search, copySelectOptions(refs.groupFilter, refs.filterViewGroup, r.group), copySelectOptions(refs.categoryFilter, refs.filterViewCategory, r.category), copySelectOptions(refs.statusFilter, refs.filterViewStatus, r.status), copySelectOptions(refs.sensitivityFilter, refs.filterViewSensitivity, r.sensitivity), refs.filterViewSortColumn.innerHTML = state.columns.map(e => `<option value="${escapeAttribute(e)}">${escapeHtml(columnLabel(e))}</option>`).join(""), setSavedSelectValue(refs.filterViewSortColumn, r.sortColumn), refs.filterViewSortDirection.value = r.sortDirection, renderColumnFilterRules(r.columnRules), refs.savedFilterViewName.value = "", refs.savedFilterViewsPanel.open = t, renderNamedFilterViews(), updateFilterViewSummary(), refs.filterViewDialog.showModal(), refs.filterViewDialog.scrollTop = 0, setTimeout(() => {
    if (updateFilterScrollButtons(), t) {
      (refs.savedFilterViewList.querySelector('[data-saved-filter-action="open"]') || refs.savedFilterViewName).focus({
        preventScroll: !0
      })
    }
  }, 0)
}

function openSavedFilterViews() {
  openDashboardFilterChooser({
    showSavedViews: !0
  })
}

function updateSavedViewsButton() {
  if (!refs.savedViewsButton) return;
  const e = state.namedFilterViews.length;
  setTwoLineActionLabel(refs.savedViewsButton, "Saved", `views · ${e}`), refs.savedViewsButton.classList.toggle("has-saved-views", e > 0), refs.savedViewsButton.setAttribute("aria-label", e ? `Open ${e} saved filter view${1===e?"":"s"}` : "Open saved filter views")
}

function renderNamedFilterViews() {
  const e = state.namedFilterViews.slice().sort((e, t) => (Number(t.savedAt) || 0) - (Number(e.savedAt) || 0));
  updateSavedViewsButton(), refs.savedFilterViewCount.textContent = e.length ? `${e.length} saved` : "None saved", refs.savedFilterViewEmpty.hidden = e.length > 0, refs.savedFilterViewList.innerHTML = e.map(e => {
    const t = dashboardFilterValues(e.filters),
      r = dashboardFilterCount(t),
      s = e.columns.filter((e, t, r) => state.columns.includes(e) && r.indexOf(e) === t),
      i = Array.isArray(e.rowOrder) && e.rowOrder.length,
      a = state.activeFilterViewId === e.id,
      o = `${r||"No"} filter${1===r?"":"s"} · ${s.length||state.columns.length} column${1===(s.length||state.columns.length)?"":"s"} · ${"desc"===t.sortDirection?"Descending":"Ascending"}${i?" · Custom order saved":""}`;
    return `<article class="saved-filter-view-card${a?" is-active":""}" data-saved-filter-view="${escapeAttribute(e.id)}"><button class="saved-filter-main" type="button" data-saved-filter-action="open"><strong>${escapeHtml(e.name)}${a?'<span class="saved-filter-active-badge">Currently viewing</span>':""}</strong><small>${escapeHtml(o)}</small></button><div class="saved-filter-actions"><button type="button" data-saved-filter-action="open">Open</button><button type="button" data-saved-filter-action="print">Print</button><button class="delete" type="button" data-saved-filter-action="delete">Delete</button></div></article>`
  }).join(""), setTimeout(updateFilterScrollButtons, 0)
}

function setTwoLineActionLabel(e, t, r) {
  if (!e) return;
  const s = document.createElement("span");
  s.className = "action-card-label", [t, r].forEach(e => {
    const t = document.createElement("span");
    t.textContent = e, s.appendChild(t)
  }), e.replaceChildren(s)
}

async function saveNamedFilterView() {
  if (!validateColumnFilterRules()) return;
  const e = refs.savedFilterViewName.value.trim().replace(/\s+/g, " ").slice(0, 60);
  if (!e) return showFilterViewError("Enter a short name for this saved filter view."), refs.savedFilterViewsPanel.open = !0, void refs.savedFilterViewName.focus();
  const r = state.namedFilterViews.find(t => t.name.toLocaleLowerCase() === e.toLocaleLowerCase()),
    payload = {
      id: r ? r.id : "",
      name: e,
      filters: selectedFilterViewValues(),
      columns: visibleTableColumns(),
      rowOrder: state.filtered.map(e => String(e["Employee Code"] || "")).filter(Boolean).slice(0, 1200)
    };
  setButtonBusy(refs.saveNamedFilterViewButton, !0, r ? "Updating…" : "Saving…");
  try {
    const t = await apiRequest("saveFilterView", payload);
    state.namedFilterViews = Array.isArray(t.views) ? t.views.map(normalizeFilterViewFromServer) : state.namedFilterViews, refs.savedFilterViewName.value = "", refs.savedFilterViewsPanel.open = !0, showFilterViewError(""), renderNamedFilterViews(), showToast(r ? `Saved filter view “${e}” updated.` : `Filter view “${e}” saved for every signed-in user.`)
  } catch (t) {
    showFilterViewError(friendlyError(t))
  } finally {
    setButtonBusy(refs.saveNamedFilterViewButton, !1, "Save current choices")
  }
}

async function handleNamedFilterViewAction(e) {
  const t = e.target.closest("[data-saved-filter-action]"),
    r = e.target.closest("[data-saved-filter-view]");
  if (!t || !r) return;
  const s = state.namedFilterViews.find(e => e.id === r.dataset.savedFilterView);
  if (!s) return;
  const o = t.dataset.savedFilterAction;
  if ("delete" === o) {
    if (!confirm(`Delete the saved filter view “${s.name}” for everyone?`)) return;
    setButtonBusy(t, !0, "Deleting…");
    try {
      const e = await apiRequest("deleteFilterView", {
        id: s.id
      });
      state.namedFilterViews = Array.isArray(e.views) ? e.views.map(normalizeFilterViewFromServer) : state.namedFilterViews.filter(e => e.id !== s.id), renderNamedFilterViews(), showToast(`Saved filter view “${s.name}” deleted.`)
    } catch (e) {
      showFilterViewError(friendlyError(e)), showToast(friendlyError(e), !0), setButtonBusy(t, !1, "Delete")
    }
    return
  }
  applyNamedFilterView(s, "print" === o)
}

function applyNamedFilterView(e, t) {
  const r = e.columns.filter((e, t, r) => state.columns.includes(e) && r.indexOf(e) === t);
  r.length && (state.dashboardColumns = frozenColumnsFirst(r), saveDashboardColumnPreference(), updateChooseColumnsButton()), setCurrentDashboardFilters(e.filters), state.inlineEditCode = "", state.page = 1, refs.filterViewDialog.close(), applyFilters();
  if (Array.isArray(e.rowOrder) && e.rowOrder.length) {
    const s = new Map(e.rowOrder.map((e, t) => [String(e), t])),
      x = new Map(state.filtered.map((e, t) => [e, t]));
    state.filtered.sort((e, t) => {
      const r = String(e["Employee Code"] || ""),
        o = String(t["Employee Code"] || ""),
        c = (s.has(r) ? s.get(r) : Number.MAX_SAFE_INTEGER) - (s.has(o) ? s.get(o) : Number.MAX_SAFE_INTEGER);
      return 0 !== c ? c : x.get(e) - x.get(t)
    }), state.manualOrderActive = !0, state.savedOrderRestored = !0
  }
  state.activeFilterViewId = e.id, state.activeFilterViewName = e.name, renderTable(), renderNamedFilterViews(), showToast(`Saved filter view “${e.name}” opened.`), t && setTimeout(openFilteredReport, 80)
}

function scrollFilterDialog(e) {
  const t = Math.max(260, Math.round(.68 * refs.filterViewDialog.clientHeight));
  refs.filterViewDialog.scrollBy({
    top: e * t,
    behavior: "smooth"
  }), setTimeout(updateFilterScrollButtons, 360)
}

function updateFilterScrollButtons() {
  if (!refs.filterViewDialog || !refs.filterScrollUp || !refs.filterScrollDown) return;
  const e = Math.max(0, refs.filterViewDialog.scrollHeight - refs.filterViewDialog.clientHeight);
  refs.filterScrollUp.disabled = refs.filterViewDialog.scrollTop <= 2, refs.filterScrollDown.disabled = refs.filterViewDialog.scrollTop >= e - 2, refs.filterScrollDown.title = e > 2 ? "Scroll down through more filter options" : "All filter options are already visible"
}

function renderColumnFilterRules(e) {
  const t = Array.isArray(e) ? e : [];
  refs.columnFilterRuleList.innerHTML = t.map((e, t) => columnFilterRuleMarkup(e, t)).join(""), refs.columnFilterRuleEmpty.hidden = t.length > 0, refs.columnFilterRuleList.querySelectorAll(".column-filter-rule").forEach(updateColumnFilterRuleValueState), setTimeout(updateFilterScrollButtons, 0)
}

function columnFilterRuleMarkup(e, t) {
  return `<div class="column-filter-rule" data-filter-rule-index="${t}"><label><span>Column</span><select data-rule-part="column">${'<option value="">Choose any column…</option>'+state.columns.map(t=>`<option value="${escapeAttribute(t)}"${e.column===t?" selected":""}>${escapeHtml(columnLabel(t))}</option>`).join("")}</select></label><label><span>Condition</span><select data-rule-part="operator">${COLUMN_FILTER_OPERATORS.map(t=>`<option value="${t.value}"${e.operator===t.value?" selected":""}>${escapeHtml(t.label)}</option>`).join("")}</select></label><label class="column-filter-value"><span>Value</span><input data-rule-part="value" type="text" maxlength="500" value="${escapeAttribute(e.value||"")}" list="columnFilterSuggestions${t}" placeholder="Type or choose a value"><datalist id="columnFilterSuggestions${t}" data-rule-suggestions></datalist></label><button class="column-filter-remove" type="button" data-rule-action="remove" aria-label="Remove this filter rule">Remove</button></div>`
}

function rawColumnFilterRulesFromChooser() {
  return [...refs.columnFilterRuleList.querySelectorAll(".column-filter-rule")].map(e => ({
    column: e.querySelector('[data-rule-part="column"]').value,
    operator: e.querySelector('[data-rule-part="operator"]').value,
    value: e.querySelector('[data-rule-part="value"]').value
  }))
}

function addColumnFilterRule() {
  const e = rawColumnFilterRulesFromChooser();
  e.push({
    column: "",
    operator: "filled",
    value: ""
  }), renderColumnFilterRules(e), showFilterViewError("");
  const t = refs.columnFilterRuleList.lastElementChild;
  t && t.querySelector('[data-rule-part="column"]').focus(), updateFilterViewSummary()
}

function handleColumnFilterRuleChange(e) {
  const t = e.target.closest(".column-filter-rule");
  t && updateColumnFilterRuleValueState(t), showFilterViewError(""), updateFilterViewSummary()
}

function handleColumnFilterRuleAction(e) {
  const t = e.target.closest('[data-rule-action="remove"]');
  t && (t.closest(".column-filter-rule").remove(), [...refs.columnFilterRuleList.children].forEach((e, t) => {
    e.dataset.filterRuleIndex = String(t)
  }), refs.columnFilterRuleEmpty.hidden = refs.columnFilterRuleList.children.length > 0, showFilterViewError(""), updateFilterViewSummary())
}

function updateColumnFilterRuleValueState(e) {
  const t = e.querySelector('[data-rule-part="column"]').value,
    r = e.querySelector('[data-rule-part="operator"]').value,
    s = e.querySelector('[data-rule-part="value"]'),
    o = e.querySelector("[data-rule-suggestions]"),
    i = columnFilterNeedsValue(r);
  s.disabled = !i, s.required = Boolean(t && i), s.placeholder = t ? `Type or choose ${columnLabel(t)}` : "Type or choose a value", o.innerHTML = columnFilterSuggestions(t).map(e => `<option value="${escapeAttribute(e)}"></option>`).join(""), i || (s.value = ""), e.classList.toggle("value-not-required", !i)
}

function validateColumnFilterRules() {
  for (const e of refs.columnFilterRuleList.querySelectorAll(".column-filter-rule")) {
    const t = e.querySelector('[data-rule-part="column"]'),
      r = t.value,
      s = e.querySelector('[data-rule-part="operator"]').value,
      o = e.querySelector('[data-rule-part="value"]');
    if (!r) return showFilterViewError("Choose a column for every added filter rule, or remove the unused rule."), t.focus(), !1;
    if (columnFilterNeedsValue(s) && !o.value.trim()) return showFilterViewError(`Enter or choose a value for the ${columnLabel(r)} filter.`), o.focus(), !1
  }
  return !0
}

function columnFilterSuggestions(e) {
  return state.columns.includes(e) ? [...new Set(state.employees.map(t => employeeColumnFilterValue(t, e)).filter(Boolean))].sort((e, t) => e.localeCompare(t, void 0, {
    numeric: !0,
    sensitivity: "base"
  })).slice(0, 150) : []
}

function showFilterViewError(e) {
  refs.filterViewError.textContent = e || "", refs.filterViewError.hidden = !e
}

function selectedFilterViewValues() {
  return dashboardFilterValues({
    search: refs.filterViewSearch.value,
    group: refs.filterViewGroup.value,
    category: refs.filterViewCategory.value,
    status: refs.filterViewStatus.value,
    sensitivity: refs.filterViewSensitivity.value,
    sortColumn: refs.filterViewSortColumn.value,
    sortDirection: refs.filterViewSortDirection.value,
    displayColumns: [],
    fieldColumns: [],
    columnRules: rawColumnFilterRulesFromChooser()
  })
}

function updateFilterViewSummary() {
  if (!refs.filterViewSummary) return;
  const e = selectedFilterViewValues(),
    t = [];
  e.search && t.push(`Search: “${e.search}”`), e.group && t.push(`Group: ${e.group}`), e.category && t.push(`Category: ${e.category}`), e.status && t.push(`Status: ${e.status}`), e.sensitivity && t.push(`Post: ${e.sensitivity}`), e.columnRules.forEach(e => t.push(`${columnLabel(e.column)} ${columnFilterOperatorLabel(e.operator).toLocaleLowerCase()}${columnFilterNeedsValue(e.operator)?` “${e.value}”`:""}`));
  const r = `Arrange by ${columnLabel(e.sortColumn)} · ${"desc"===e.sortDirection?"Descending":"Ascending"}`;
  refs.filterViewSummary.textContent = t.length ? `${t.length} filter${1===t.length?"":"s"} · ${t.join(" · ")} · ${r}` : `All employees · ${r}`
}

function setCurrentDashboardFilters(e) {
  const t = dashboardFilterValues(e);
  refs.globalSearch.value = t.search, setSavedSelectValue(refs.groupFilter, t.group), setSavedSelectValue(refs.categoryFilter, t.category), setSavedSelectValue(refs.statusFilter, t.status), setSavedSelectValue(refs.sensitivityFilter, t.sensitivity), state.sortColumn = t.sortColumn, state.sortDirection = t.sortDirection, state.filterDisplayColumns = [], state.fieldFilterColumns = [], state.columnFilterRules = t.columnRules, populateFieldFilterColumns()
}

function applyDashboardFilterView() {
  if (!validateColumnFilterRules()) return;
  const e = selectedFilterViewValues();
  setCurrentDashboardFilters(e), state.inlineEditCode = "", state.page = 1, refs.filterViewDialog.close(), applyFilters();
  const t = dashboardFilterCount(e);
  showToast(t ? `${t} dashboard filter${1===t?"":"s"} saved. Filtered rows are ready for direct editing.` : "Default dashboard filters cleared. All employees are shown.")
}

function clearDashboardFilterView() {
  setCurrentDashboardFilters(dashboardFilterValues({})), refs.filterViewDialog.close(), state.inlineEditCode = "", state.page = 1, applyFilters(), showToast("Saved dashboard filters cleared. All employees are shown.")
}

function columnLabel(e) {
  return String(state.columnLabels[e] || DEFAULT_COLUMN_LABELS[e] || e)
}

function defaultLabelsForColumns() {
  const e = new Map(state.customColumns.map(e => [e.key, e.label]));
  return state.columns.reduce((t, r) => (t[r] = DEFAULT_COLUMN_LABELS[r] || e.get(r) || r, t), {})
}

function applyColumnMetadata(e) {
  Array.isArray(e && e.columns) && e.columns.length && (state.columns = e.columns.map(String)), Array.isArray(e && e.customColumns) && (state.customColumns = e.customColumns.filter(e => e && e.key).map(e => ({
    key: String(e.key),
    label: String(e.label || e.key)
  }))), e && e.columnLabels && (state.columnLabels = Object.assign({}, DEFAULT_COLUMN_LABELS, e.columnLabels)), state.columns.includes(state.sortColumn) || (state.sortColumn = "Sl No.", state.sortDirection = "asc")
}

function handleHeaderLabelInput(e) {
  e.target.closest("[data-header-key]") && "admin" === state.role && (state.headerLabelsDirty = !0, refs.saveHeadersButton.disabled = !1)
}
async function saveHeaderLabels() {
  if ("admin" !== state.role) return;
  const e = [...refs.tableHead.querySelectorAll("[data-header-key]")];
  if (!e.length) return void showToast("No visible dashboard headings are available to edit.", !0);
  const t = new Set(e.map(e => e.dataset.headerKey)),
    r = state.columns.reduce((e, t) => (e[t] = columnLabel(t).trim() || DEFAULT_COLUMN_LABELS[t] || t, e), {}),
    s = new Map;
  state.columns.forEach(e => {
    t.has(e) || s.set(r[e].toLocaleLowerCase(), e)
  });
  for (const t of e) {
    const e = t.value.trim();
    if (!e) return showToast("Every column must have a header name.", !0), void t.focus();
    const o = e.toLocaleLowerCase();
    if (s.has(o)) return showToast(`Each header name must be different. “${e}” is already used by another column.`, !0), void t.focus();
    s.set(o, t.dataset.headerKey), r[t.dataset.headerKey] = e
  }
  setButtonBusy(refs.saveHeadersButton, !0, "Saving…");
  try {
    const e = await apiRequest("saveColumnLabels", {
      columnLabels: r
    });
    applyColumnMetadata(e), state.columnLabels = Object.assign({}, DEFAULT_COLUMN_LABELS, e.columnLabels || r), state.headerLabelsDirty = !1, showToast("Visible header names saved. Hidden column headings were preserved."), state.headerEditEnabled = !1, buildTableHeader(), updateHeaderEditButtons()
  } catch (e) {
    showToast(friendlyError(e), !0)
  } finally {
    setButtonBusy(refs.saveHeadersButton, !1, "Save headers"), refs.saveHeadersButton.disabled = !state.headerLabelsDirty
  }
}
async function resetHeaderLabels() {
  if ("admin" === state.role && confirm("Restore all visible dashboard headers to their standard names?")) {
    setButtonBusy(refs.resetHeadersButton, !0, "Resetting…");
    try {
      const e = await apiRequest("saveColumnLabels", {
        columnLabels: defaultLabelsForColumns()
      });
      applyColumnMetadata(e), state.columnLabels = Object.assign({}, DEFAULT_COLUMN_LABELS, e.columnLabels || {}), state.headerLabelsDirty = !1, state.headerEditEnabled = !1, buildTableHeader(), updateHeaderEditButtons(), showToast("Standard header names restored.")
    } catch (e) {
      showToast(friendlyError(e), !0)
    } finally {
      setButtonBusy(refs.resetHeadersButton, !1, "Reset headers")
    }
  }
}

function openColumnManager() {
  "admin" === state.role && (refs.columnManagerError.textContent = "", refs.newColumnName.value = "", renderColumnManager(), refs.columnManagerDialog.showModal(), setTimeout(() => refs.newColumnName.focus(), 30))
}

function renderColumnManager() {
  refs.customColumnEmpty.hidden = 0 !== state.customColumns.length, refs.customColumnList.innerHTML = state.customColumns.map(e => `\n    <div class="custom-column-item">\n      <div><strong>${escapeHtml(columnLabel(e.key))}</strong><small>Custom employee field · editable in every employee record</small></div>\n      <button class="column-delete-btn" type="button" data-delete-column="${escapeAttribute(e.key)}">Delete column</button>\n    </div>\n  `).join("")
}
async function addCustomColumn(e) {
  e.preventDefault();
  const t = refs.newColumnName.value.trim();
  if (refs.columnManagerError.textContent = "", !t) return;
  const r = refs.columnManagerForm.querySelector('button[type="submit"]');
  setButtonBusy(r, !0, "Adding…");
  try {
    applyColumnMetadata(await apiRequest("addCustomColumn", {
      label: t
    })), refs.newColumnName.value = "", renderColumnManager(), showToast(`Column “${t}” added. It is now available in employee records.`), await loadEmployees(!0), renderColumnManager()
  } catch (e) {
    refs.columnManagerError.textContent = friendlyError(e)
  } finally {
    setButtonBusy(r, !1, "Add column")
  }
}
async function handleColumnManagerAction(e) {
  const t = e.target.closest("[data-delete-column]");
  if (!t || "admin" !== state.role) return;
  const r = t.dataset.deleteColumn;
  if (!state.customColumns.find(e => e.key === r)) return;
  const s = columnLabel(r);
  if (confirm(`Delete the custom column “${s}”?\n\nAll values stored in this column will be removed. A Drive backup will be created first.`)) {
    setButtonBusy(t, !0, "Deleting…"), refs.columnManagerError.textContent = "";
    try {
      const e = await apiRequest("deleteCustomColumn", {
        key: r
      });
      applyColumnMetadata(e), renderColumnManager(), showToast(`Column “${s}” deleted. Backup created: ${e.backupFileName||"employee backup"}.`), await loadEmployees(!0), renderColumnManager()
    } catch (e) {
      refs.columnManagerError.textContent = friendlyError(e)
    } finally {
      t.isConnected && setButtonBusy(t, !1, "Delete column")
    }
  }
}

function populateFilters() {
  populateSelect(refs.groupFilter, uniqueValues("Grp"), "All groups"), populateSelect(refs.categoryFilter, uniqueValues("Cat"), "All categories");
  const e = [...new Set(STRENGTH_STATUSES.concat(state.employees.some(e => !String(e["Strength Status"] || "").trim()) ? ["Not set"] : []))];
  populateSelect(refs.statusFilter, e, "All strength statuses");
  const t = [...new Set(SENSITIVITY_VALUES.concat(state.employees.some(e => !String(e["Post Sensitivity"] || "").trim()) ? ["Not set"] : []))];
  populateSelect(refs.sensitivityFilter, t, "All post sensitivities")
}

function populateFieldFilterColumns() {
  const e = new Set(state.fieldFilterColumns.filter(e => state.columns.includes(e)));
  state.fieldFilterColumns = [...e], refs.fieldFilterOptions.innerHTML = state.columns.map(t => `<label><input type="checkbox" value="${escapeAttribute(t)}"${e.has(t)?" checked":""}><span>${escapeHtml(columnLabel(t))}</span></label>`).join(""), updateFieldFilterPickerSummary()
}

function selectedFieldFilterColumns() {
  return [...refs.fieldFilterOptions.querySelectorAll('input[type="checkbox"]:checked')].map(e => e.value).filter(e => state.columns.includes(e))
}

function updateFieldFilterPickerSummary() {
  const e = selectedFieldFilterColumns();
  e.length ? e.length <= 2 ? refs.fieldFilterPickerSummary.textContent = e.map(columnLabel).join(" + ") : refs.fieldFilterPickerSummary.textContent = `${e.length} columns selected` : refs.fieldFilterPickerSummary.textContent = "Choose columns…"
}

function applyParticularFieldFilter() {
  const e = selectedFieldFilterColumns();
  e.length ? (state.fieldFilterColumns = e, state.inlineEditCode = "", state.page = 1, refs.clearFieldFilter.disabled = !1, refs.fieldFilterPicker.open = !1, applyFilters(), showToast(`Showing employees where ${e.map(columnLabel).join(", ")} ${1===e.length?"is":"are"} filled. Use Edit filtered row beside any result.`)) : showToast("Select at least one field or subject column.", !0)
}

function resetParticularFieldFilter() {
  state.fieldFilterColumns = [], state.inlineEditCode = "", refs.fieldFilterOptions.querySelectorAll('input[type="checkbox"]').forEach(e => {
    e.checked = !1
  }), updateFieldFilterPickerSummary(), refs.fieldFilterPicker.open = !1, refs.clearFieldFilter.disabled = !0, state.page = 1, applyFilters()
}

function hasParticularFieldFilter() {
  return state.fieldFilterColumns.length > 0
}

function hasFocusedColumnFilter() {
  return state.filterDisplayColumns.length > 0 || hasParticularFieldFilter() || state.columnFilterRules.length > 0
}

function employeeColumnFilterValue(e, t) {
  return "Strength Status" === t ? strengthStatus(e) : "Post Sensitivity" === t ? sensitivityStatus(e) : String(null == e[t] ? "" : e[t]).trim()
}

function employeeMatchesColumnRule(e, t) {
  const r = employeeColumnFilterValue(e, t.column),
    s = r.toLocaleLowerCase(),
    o = String(t.value || "").trim().toLocaleLowerCase();
  return "show-all" === t.operator || ("filled" === t.operator ? Boolean(r) : "blank" === t.operator ? !r : "equals" === t.operator ? s === o : "not-equals" === t.operator ? s !== o : "starts-with" === t.operator ? s.startsWith(o) : s.includes(o))
}

function uniqueValues(e) {
  return [...new Set(state.employees.map(t => String(t[e] || "").trim()).filter(Boolean))].sort((e, t) => e.localeCompare(t, void 0, {
    numeric: !0
  }))
}

function populateSelect(e, t, r) {
  const s = e.value;
  e.innerHTML = `<option value="">${escapeHtml(r)}</option>` + t.map(e => `<option value="${escapeAttribute(e)}">${escapeHtml(e)}</option>`).join(""), t.includes(s) && (e.value = s)
}

function applyFilters() {
  hrQuickFilterCount_();
  state.page = 1, state.manualOrderActive = !1, state.savedOrderRestored = !1, state.activeFilterViewId = "", state.activeFilterViewName = "";
  const e = refs.globalSearch.value.trim().toLocaleLowerCase(),
    t = refs.groupFilter.value,
    r = refs.categoryFilter.value,
    s = refs.statusFilter.value,
    o = refs.sensitivityFilter.value,
    i = state.fieldFilterColumns,
    n = state.columnFilterRules;
  state.search = e, saveDashboardFilterPreference(), state.filtered = state.employees.filter(a => {
    const l = state.employeeSearchIndex.get(a) || "",
      d = i.every(e => String(null == a[e] ? "" : a[e]).trim()),
      c = n.every(e => employeeMatchesColumnRule(a, e));
    return (!e || l.includes(e)) && (!t || a.Grp === t) && (!r || a.Cat === r) && (!s || strengthStatus(a) === s) && (!o || sensitivityStatus(a) === o) && (!i.length || d) && (!n.length || c)
  }), sortEmployees(), applySavedManualOrder(), updateStats(), updateFieldFilterSummary(), updateChooseFiltersButton(), resetDirectoryScrollPosition(), renderTable()
}

function resetDirectoryScrollPosition() {
  refs.employeeTableWrap && (refs.employeeTableWrap.scrollTop = 0, requestAnimationFrame(updateDirectoryScrollButtons))
}

function scrollEmployeeDirectory(e) {
  const t = refs.employeeTableWrap;
  if (!t) return;
  const r = Math.max(180, Math.round(.72 * t.clientHeight));
  t.scrollBy({
    top: e * r,
    behavior: "smooth"
  }), window.setTimeout(updateDirectoryScrollButtons, 280)
}

function updateDirectoryScrollButtons() {
  const e = refs.employeeTableWrap;
  if (!e || !refs.tableScrollUp || !refs.tableScrollDown) return;
  const t = e.scrollHeight > e.clientHeight + 2;
  refs.tableScrollUp.disabled = !t || e.scrollTop <= 2, refs.tableScrollDown.disabled = !t || e.scrollTop + e.clientHeight >= e.scrollHeight - 2
}

function clearFilters() {
  refs.globalSearch.value = "", refs.groupFilter.value = "", refs.categoryFilter.value = "", refs.statusFilter.value = "", refs.sensitivityFilter.value = "", state.filterDisplayColumns = [], state.fieldFilterColumns = [], state.columnFilterRules = [], refs.fieldFilterOptions.querySelectorAll('input[type="checkbox"]').forEach(e => {
    e.checked = !1
  }), updateFieldFilterPickerSummary(), refs.fieldFilterPicker.open = !1, refs.clearFieldFilter.disabled = !0, state.page = 1, applyFilters(), showToast("Filters cleared. The saved default filter view has been reset.")
}

function updateFieldFilterSummary() {
  if (!hasParticularFieldFilter()) return refs.fieldFilterSummary.textContent = "Choose one or more columns. Employees whose selected columns are all filled will appear for direct editing.", void(refs.clearFieldFilter.disabled = !0);
  const e = state.fieldFilterColumns.map(columnLabel);
  refs.fieldFilterSummary.textContent = `${state.filtered.length} employee${1===state.filtered.length?"":"s"} have all selected columns filled: ${e.join(", ")}. Choose Edit filtered row below.`, refs.clearFieldFilter.disabled = !1
}

function sortBy(e) {
  state.sortColumn === e ? state.sortDirection = "asc" === state.sortDirection ? "desc" : "asc" : (state.sortColumn = e, state.sortDirection = "asc"), state.manualOrderActive = !1, state.savedOrderRestored = !1, saveDashboardFilterPreference(), sortEmployees(), renderTable()
}

function sortEmployees() {
  const e = "asc" === state.sortDirection ? 1 : -1,
    t = state.sortColumn,
    r = new Set(["DoB", "DoR", "DoJ Govt", "DoJ in Current Office", "Relieving Date"]);
  state.filtered.sort((s, o) => {
    const i = "Strength Status" === t ? strengthStatus(s) : "Post Sensitivity" === t ? sensitivityStatus(s) : String(null == s[t] ? "" : s[t]).trim(),
      n = "Strength Status" === t ? strengthStatus(o) : "Post Sensitivity" === t ? sensitivityStatus(o) : String(null == o[t] ? "" : o[t]).trim();
    if (!i && !n) return 0;
    if (!i) return 1;
    if (!n) return -1;
    if (r.has(t)) {
      const t = parseDate(i),
        r = parseDate(n);
      if (t && r) return (t.getTime() - r.getTime()) * e
    }
    return i.localeCompare(n, void 0, {
      numeric: !0,
      sensitivity: "base"
    }) * e
  })
}

function moveFilteredEmployee(e, t) {
  if (!hasActiveDashboardFilter()) return;
  const r = state.filtered.findIndex(t => String(t["Employee Code"] || "") === String(e || "")),
    s = r + t;
  r < 0 || s < 0 || s >= state.filtered.length || ([state.filtered[r], state.filtered[s]] = [state.filtered[s], state.filtered[r]], state.manualOrderActive = !0, state.savedOrderRestored = !1, state.inlineEditCode = "", renderTable(), showToast(`Employee moved ${t<0?"up":"down"}. Serial numbers have been updated for this filtered view.`))
}

function renderTable() {
  hrMobileRender_();
  hrDirectoryLayout_();
  const xlsx=document.getElementById("hrDirectoryXlsx");if(xlsx)xlsx.disabled=!state.filtered.length||!state.token;
  buildTableHeader();
  const e = visibleTableColumns();
  refs.employeeTable.classList.toggle("has-frozen-serial", e.includes("Sl No.")), refs.employeeTable.classList.toggle("has-frozen-employee-name", e.includes("Employee Name")), refs.employeeTable.classList.toggle("focused-columns-table", hasFocusedColumnFilter()), refs.employeeTable.classList.toggle("customized-columns-table", isDashboardColumnCustomized()), refs.employeeTable.classList.toggle("wide-actions-table", "admin" === state.role && (state.directEditEnabled || hasActiveDashboardFilter()));
  const t = state.filtered.length,
    r = state.filtered;
  refs.tableBody.innerHTML = r.map((r, s) => {
    const o = 0 + s + 1,
      i = String(r["Employee Code"] || ""),
      n = hasActiveDashboardFilter(),
      a = state.inlineEditCode === i,
      l = e.map(e => {
        if (a) return renderInlineCell(r, e, o);
        let t = "Sl No." === e ? String(o) : null == r[e] ? "" : String(r[e]),
          s = ["DoB", "DoR", "DoJ Govt", "DoJ in Current Office", "Relieving Date"].includes(e) ? formatDate(t) : t,
          i = highlight(s, state.search);
        "Grp" === e && t && (i = `<span class="badge group">${escapeHtml(t)}</span>`), "Cat" === e && t && (i = `<span class="badge category">${escapeHtml(t)}</span>`), "Strength Status" === e && (s = strengthStatus(r), i = `<span class="badge strength ${strengthClass(s)}"${hrAutoRetired_(r)?' title="Automatically retired after recorded DoR; saved status unchanged"':""}>${escapeHtml(s)}${hrAutoRetired_(r)?' <small class="hr-auto-retired-label">Auto</small>':""}</span>`), "Post Sensitivity" === e && (s = sensitivityStatus(r), i = `<span class="badge sensitivity ${sensitivityClass(s)}">${escapeHtml(s)}</span>`);
        const n = [];
        ["REMARK ADMN", "Present/Permanent Address"].includes(e) && n.push("remarks-cell"), isLongDashboardTextColumn(e) && n.push("long-text-dashboard-column");
        const l = columnVisualClass(e);
        l && n.push(l);
        const d = ["Grp", "Cat", "Strength Status", "Post Sensitivity"].includes(e) && i,
          c = !String(s || "").trim();
        let u = i || "—";
        c || "employee-name-column" !== l || (u = `<span class="employee-name-deep-blue">${i}</span>`), !c && isPendingWorkColumn(e) && (u = `<span class="pending-work-red-text">${i}</span>`);
        const m = d ? i : `<span class="cell-text value-highlight${c?" empty-value":""}">${u}</span>`;
        return `<td class="${n.join(" ")}" data-column-key="${escapeAttribute(e)}" title="${escapeAttribute(s)}">${m}</td>`
      }).join(""),
      d = escapeAttribute(r["Employee Name"] || "employee");
    let c = "";
    if ("admin" === state.role)
      if (a) {
        const e = pendingWorkColumnKey(),
          t = e ? pendingWorkItems(r[e]).length : 0,
          s = e ? `<button class="row-action inline-finished-work" data-action="inline-work" data-code="${escapeAttribute(i)}">Move finished${t?` · ${t}`:""}</button>` : "";
        c = `<td class="admin-column" data-column-key="Actions"><div class="action-cell inline-actions"><button class="row-action save" data-action="inline-save" data-code="${escapeAttribute(i)}">Save</button>${s}<button class="row-action" data-action="inline-cancel" data-code="${escapeAttribute(i)}">Cancel</button></div></td>`
      } else if (state.directEditEnabled || n) {
      c = `<td class="admin-column" data-column-key="Actions"><div class="action-cell">${n?`<span class="manual-order-controls" aria-label="Manually arrange this employee in the filtered list"><button class="row-action order-arrow" data-action="move-up" data-code="${escapeAttribute(i)}" title="Move employee up" aria-label="Move ${d} up"${0===s?" disabled":""}>↑</button><button class="row-action order-arrow" data-action="move-down" data-code="${escapeAttribute(i)}" title="Move employee down" aria-label="Move ${d} down"${s===t-1?" disabled":""}>↓</button></span>`:""}<button class="row-action inline-edit" data-action="inline-edit" data-code="${escapeAttribute(i)}">${n?"Edit filtered row":"Edit row"}</button><button class="row-action" data-action="edit" data-code="${escapeAttribute(i)}">Full form</button><button class="row-action delete" data-action="delete" data-code="${escapeAttribute(i)}">Delete</button></div></td>`
    } else c = `<td class="admin-column" data-column-key="Actions"><div class="action-cell"><button class="row-action" data-action="edit" data-code="${escapeAttribute(i)}">Edit</button><button class="row-action delete" data-action="delete" data-code="${escapeAttribute(i)}">Delete</button></div></td>`;
    const u = escapeAttribute(r["Employee Code"]);
    return `<tr class="${a?"employee-row inline-row-active":"employee-row"}" tabindex="${a?"-1":"0"}" data-employee-code="${u}" aria-label="${a?"Editing":"View full details for"} ${d}">${l}${c}</tr>`
  }).join(""), refs.tableBody.querySelectorAll(".inline-long-text").forEach(e => {
    e.style.height = "auto", e.style.height = `${e.scrollHeight}px`
  }), applySavedColumnWidths(), refs.emptyState.hidden = 0 !== t, refs.employeeTable.hidden = 0 === t;
  const s = state.headerEditEnabled ? " · Header editing is on — rename headings, then choose Save headers" : hasActiveDashboardFilter() ? " · Filtered view · Sort by heading · Edit or arrange rows" + (state.activeFilterViewName ? ` · Saved view: "${state.activeFilterViewName}"` : state.savedOrderRestored ? " · Saved order restored" : state.manualOrderActive ? " · Unsaved manual order" : "") : isDashboardColumnCustomized() ? ` · Custom view: ${e.length} selected columns` : state.directEditEnabled ? " · Row editing is on — choose Edit row, then Save" : t ? " · Click a row for full details" : "";
  refs.resultSummary.textContent = `${t} record${1===t?"":"s"}${state.search?" matching search":""}${s}`, refs.pageInfo.textContent = t ? `Showing all ${t} employee${1===t?"":"s"} · Scroll the page to view every row` : "Showing 0 employees", updateSaveOrderButtons(), requestAnimationFrame(updateDirectoryScrollButtons)
}

function toggleDirectEdit() {
  "admin" === state.role && (state.directEditEnabled && state.inlineEditCode && !confirm("Turn off row editing and discard the unsaved row changes?") || !state.directEditEnabled && state.headerEditEnabled && state.headerLabelsDirty && !confirm("Discard the unsaved header-name changes and start editing rows?") || (state.headerEditEnabled = !1, state.headerLabelsDirty = !1, state.directEditEnabled = !state.directEditEnabled, state.inlineEditCode = "", updateDirectEditButton(), updateHeaderEditButtons(), renderTable(), showToast(state.directEditEnabled ? "Row editing is on. Choose Edit row beside an employee." : "Row editing is off.")))
}

function updateDirectEditButton() {
  refs.directEditToggle && (refs.directEditToggle.classList.toggle("active", state.directEditEnabled), refs.directEditToggle.setAttribute("aria-pressed", String(state.directEditEnabled)), refs.directEditToggle.textContent = state.directEditEnabled ? "Finish row edit" : "Edit rows")
}

function toggleHeaderEdit() {
  "admin" === state.role && (state.headerEditEnabled && state.headerLabelsDirty && !confirm("Finish header editing and discard the unsaved header-name changes?") || (state.headerEditEnabled || !state.inlineEditCode || confirm("Discard the unsaved row changes and start editing headers?")) && (state.directEditEnabled = !1, state.inlineEditCode = "", state.headerEditEnabled = !state.headerEditEnabled, state.headerLabelsDirty = !1, updateDirectEditButton(), updateHeaderEditButtons(), renderTable(), showToast(state.headerEditEnabled ? "Header editing is on. Rename a heading and choose Save headers." : "Header editing is off.")))
}

function updateHeaderEditButtons() {
  if (!refs.editHeadersButton) return;
  refs.editHeadersButton.classList.toggle("active", state.headerEditEnabled), refs.editHeadersButton.setAttribute("aria-pressed", String(state.headerEditEnabled)), refs.editHeadersButton.textContent = state.headerEditEnabled ? "Cancel header edit" : "Edit headers";
  const e = "admin" === state.role && state.headerEditEnabled;
  refs.saveHeadersButton.hidden = !e, refs.resetHeadersButton.hidden = !e, refs.saveHeadersButton.disabled = !state.headerLabelsDirty
}

function renderInlineCell(e, t, r) {
  const s = "Sl No." === t ? String(r) : null == e[t] ? "" : String(e[t]),
    o = columnVisualClass(t);
  if ("Sl No." === t || "AGE" === t) return `<td class="inline-readonly-cell${o?` ${o}`:""}" data-column-key="${escapeAttribute(t)}"><span class="inline-readonly" data-inline-calculated="${escapeAttribute(t)}">${escapeHtml(s||"—")}</span></td>`;
  if ("Strength Status" === t) return `<td class="${o}" data-column-key="${escapeAttribute(t)}">${inlineSelect(t,s,STRENGTH_STATUSES,!0)}</td>`;
  if ("Post Sensitivity" === t) return `<td class="${o}" data-column-key="${escapeAttribute(t)}">${inlineSelect(t,s,SENSITIVITY_VALUES,!0)}</td>`;
  const i = ["DoB", "DoR", "Relieving Date", "DoJ Govt", "DoJ in Current Office"].includes(t) ? "date" : "Email" === t ? "email" : "Mob" === t ? "tel" : "text",
    n = "date" === i ? toIsoDate(s) : s,
    a = ["Employee Name", "Employee Code"].includes(t) ? " required" : "",
    l = "Relieving Date" === t && isPresentStrengthStatus(hrRecordedStrength_(e)) ? " disabled" : "",
    d = inlineMaxLength(t),
    c = [];
  return ["REMARK ADMN", "Present/Permanent Address"].includes(t) && c.push("remarks-cell"), isLongDashboardTextColumn(t) && c.push("long-text-dashboard-column"), o && c.push(o), isLongDashboardTextColumn(t) ? `<td class="${c.join(" ")}" data-column-key="${escapeAttribute(t)}"><textarea class="inline-edit-input inline-long-text" data-inline-field="${escapeAttribute(t)}" rows="2" aria-label="${escapeAttribute(detailLabel(t))}"${a}${d?` maxlength="${d}"`:""}>${escapeHtml(n)}</textarea></td>` : `<td class="${c.join(" ")}" data-column-key="${escapeAttribute(t)}"><input class="inline-edit-input" type="${i}" data-inline-field="${escapeAttribute(t)}" value="${escapeAttribute(n)}" aria-label="${escapeAttribute(detailLabel(t))}"${a}${l}${d?` maxlength="${d}"`:""}></td>`
}

function handleInlineLongTextResize(e) {
  const t = e.target.closest(".inline-long-text");
  t && (t.style.height = "auto", t.style.height = `${t.scrollHeight}px`)
}

function inlineSelect(e, t, r, s) {
  const o = (t && !r.includes(t) ? [t].concat(r) : r).map(e => `<option value="${escapeAttribute(e)}"${e===t?" selected":""}>${escapeHtml(e)}</option>`).join("");
  return `<select class="inline-edit-select" data-inline-field="${escapeAttribute(e)}" aria-label="${escapeAttribute(detailLabel(e))}"${s?" required":""}><option value="">Select…</option>${o}</select>`
}

function inlineMaxLength(e) {
  return state.customColumns.some(t => t.key === e) ? 500 : {
    "Employee Name": 100,
    "Employee Code": 30,
    Designation: 80,
    Grp: 30,
    "REMARK ADMN": 500,
    Cat: 30,
    "Present/Permanent Address": 500,
    Mob: 15,
    Email: 120
  } [e] || 0
}

function statCardCatalog() {
  const e = state.employees,
    t = hrProfileDate_(hrRetirementToday_()),
    r = addYears(t, 2),
    s = {
      Present: "✓",
      "Present Oth Off": "P",
      Relieved: "R",
      "Relieved Oth Off": "R",
      Transferred: "T",
      "Transferred Oth Off": "T",
      Retired: "Rt",
      "Retired Oth Off": "Rt"
    },
    o = [{
      id: "total",
      icon: "👥",
      short: "Total",
      label: "Total employees",
      note: "Employee master",
      count: e.length
    }, {
      id: "present",
      icon: "✓",
      short: "Present",
      label: "Present strength",
      note: "Marked present",
      count: e.filter(e => isPresentStrengthStatus(strengthStatus(e))).length
    }, {
      id: "present-sensitive",
      icon: "S",
      short: "Sensitive",
      label: "Present · Sensitive",
      note: "Sensitive posts",
      count: e.filter(e => isPresentStrengthStatus(strengthStatus(e)) && "Sensitive" === sensitivityStatus(e)).length
    }, {
      id: "present-nonsensitive",
      icon: "NS",
      short: "Non-Sens.",
      label: "Present · Non-Sensitive",
      note: "Non-Sensitive posts",
      count: e.filter(e => isPresentStrengthStatus(strengthStatus(e)) && "Non-Sensitive" === sensitivityStatus(e)).length
    }, {
      id: "retiring-24",
      icon: "⌛",
      short: "Retiring",
      label: "Retiring in 24 months",
      note: "Present staff · recorded DoR",
      count: e.filter(e => {
        const s = hrProfileDate_(e.DoR);
        return isPresentStrengthStatus(strengthStatus(e)) && s && s >= t && s <= r
      }).length
    }];
  STRENGTH_STATUSES.forEach(t => {
    o.push({
      id: `strength-${t}`,
      icon: s[t] || t.charAt(0),
      short: t.length > 10 ? t.slice(0, 9) + "…" : t,
      label: `${t} employees`,
      note: "Strength status",
      count: e.filter(e => strengthStatus(e) === t).length
    })
  }), uniqueValues("Grp").forEach(e => {
    o.push({
      id: `group-${e}`,
      icon: e.charAt(0).toUpperCase(),
      short: `Grp ${e}`,
      label: `Group ${e} employees`,
      note: "Current records",
      count: state.employees.filter(t => String(t.Grp || "").trim() === e).length
    })
  }), uniqueValues("Cat").forEach(e => {
    o.push({
      id: `category-${e}`,
      icon: "C",
      short: `Cat ${e}`,
      label: `Category ${e} employees`,
      note: "Current records",
      count: state.employees.filter(t => String(t.Cat || "").trim() === e).length
    })
  });
  const i = ["blue", "teal", "rose", "aqua", "amber", "violet"];
  return o.map((e, t) => Object.assign({
    color: i[t % i.length]
  }, e))
}

function readStatCardSelection() {
  try {
    const e = JSON.parse(localStorage.getItem(STAT_CARD_STORAGE_KEY) || "null");
    return Array.isArray(e) && e.length ? e.slice(0, 6) : null
  } catch {
    return null
  }
}

function saveStatCardSelection(e) {
  try {
    localStorage.setItem(STAT_CARD_STORAGE_KEY, JSON.stringify(e))
  } catch {}
}

function statCardHtml(e) {
  return `<article class="stat-card ${e.color}"><div class="stat-icon">${escapeHtml(e.icon)}</div><div><span data-short="${escapeAttribute(e.short)}">${escapeHtml(e.label)}</span><strong>${e.count.toLocaleString("en-IN")}</strong><small>${escapeHtml(e.note)}</small></div></article>`
}

function updateStats() {
  if (!refs.statCardGrid) return;
  const e = statCardCatalog(),
    t = new Map(e.map(e => [e.id, e])),
    r = hrLayoutOffice_.cards;
  let s = (state.statCardSelection || readStatCardSelection() || r).filter(e => t.has(e));
  s.length || (s = r.filter(e => t.has(e))), s.length || (s = e.slice(0, 6).map(e => e.id)), state.statCardSelection = s, refs.statCardGrid.innerHTML = s.map(e => statCardHtml(t.get(e))).join("")
}

function openStatCardDialog() {
  renderStatCardOptions(), refs.statCardDialog.showModal()
}

function renderStatCardOptions() {
  const e = statCardCatalog(),
    t = new Set(state.statCardSelection || []);
  refs.statCardOptions.innerHTML = e.map(e => `<label class="stat-card-option${t.has(e.id)?" is-checked":""}"><input type="checkbox" value="${escapeAttribute(e.id)}"${t.has(e.id)?" checked":""}${!t.has(e.id)&&t.size>=6?" disabled":""}><span class="stat-card-option-icon">${escapeHtml(e.icon)}</span><span class="stat-card-option-text"><strong>${escapeHtml(e.label)}</strong><small>${e.count.toLocaleString("en-IN")} · ${escapeHtml(e.note)}</small></span></label>`).join(""), updateStatCardPickerSummary()
}

function updateStatCardPickerSummary() {
  const e = (state.statCardSelection || []).length;
  refs.statCardPickerSummary.textContent = `${e} of 6 selected`
}

function handleStatCardToggle(e) {
  const t = e.target.closest('input[type="checkbox"]');
  if (!t) return;
  let r = (state.statCardSelection || []).slice();
  t.checked ? r.length < 6 && r.push(t.value) : r = r.filter(e => e !== t.value), state.statCardSelection = r, saveStatCardSelection(r), updateStats(), renderStatCardOptions()
}

function resetStatCardSelection() {
  state.statCardSelection = null, localStorage.removeItem(STAT_CARD_STORAGE_KEY), updateStats(), renderStatCardOptions(), showToast("Office-default stat cards restored.")
}

function openReports() {
  resetReportForm(!1), generateReport(), refs.reportDialog.showModal(), setTimeout(() => refs.reportType.focus(), 30)
}

function openFilteredReport() {
  state.reportPrintColumns = null, refs.reportType.value = "filtered", updateReportControls(), generateReport(), refs.reportDialog.showModal(), setTimeout(() => refs.reportPrintButton.focus(), 30)
}

function currentFilterCriteria() {
  const e = [],
    t = refs.globalSearch.value.trim();
  return t && e.push(`Search contains “${t}”`), refs.groupFilter.value && e.push(`Group: ${refs.groupFilter.value}`), refs.categoryFilter.value && e.push(`Category: ${refs.categoryFilter.value}`), refs.statusFilter.value && e.push(`Strength Status: ${refs.statusFilter.value}`), refs.sensitivityFilter.value && e.push(`Post Sensitivity: ${refs.sensitivityFilter.value}`), state.columnFilterRules.forEach(t => e.push(`${columnLabel(t.column)} ${columnFilterOperatorLabel(t.operator).toLocaleLowerCase()}${columnFilterNeedsValue(t.operator)?` “${t.value}”`:""}`)), state.savedOrderRestored && e.push("Saved employee order restored"), e.length ? e.join(" · ") : "No dashboard filter applied; all employees are included."
}

function resetReportForm(e) {
  refs.reportForm.reset(), refs.reportType.value = "age", refs.reportReferenceDate.value = isoToday(), refs.reportAgeMin.value = "50", refs.reportAgeMax.value = "60", refs.reportFromDate.value = isoToday(), refs.reportToDate.value = toIsoLocal(addYears(new Date, 2)), refs.reportTextValue.value = "", initReportHeaderFooterFields(), initReportOrientationField(), initReportAlignmentField(), updateReportControls(), e && generateReport()
}

function updateReportControls() {
  const e = refs.reportType.value,

    t = "age" === e,
    r = Object.prototype.hasOwnProperty.call(DATE_REPORTS, e),
    s = ["strength", "sensitivity", "group", "category"].includes(e);
  const adminField = document.getElementById("hrAdminReportSearchField");
  if (adminField) adminField.hidden = !hrAdminReportSpec_(e);
  hrReportInvalidate_();
  if (state.reportPrintColumns = null, refs.reportPrintColumnsField && renderReportPrintColumnsOptions(), refs.reportReferenceField.hidden = !t, refs.reportAgeMinField.hidden = !t, refs.reportAgeMaxField.hidden = !t, refs.reportFromField.hidden = !r, refs.reportToField.hidden = !r, refs.reportValueField.hidden = !s, refs.reportTextField.hidden = "designation" !== e, !s) return;
  const o = {
    strength: {
      label: "Strength status",
      first: "All strength statuses",
      values: STRENGTH_STATUSES.concat("Not set")
    },
    sensitivity: {
      label: "Post sensitivity",
      first: "All post sensitivities",
      values: SENSITIVITY_VALUES.concat("Not set")
    },
    group: {
      label: "Employee group",
      first: "All groups",
      values: uniqueValues("Grp")
    },
    category: {
      label: "Employee category",
      first: "All categories",
      values: uniqueValues("Cat")
    }
  } [e];
  refs.reportValueLabel.textContent = o.label, populateSelect(refs.reportValue, o.values, o.first)
}

function applyReportPreset(e) {
  const t = e.currentTarget.dataset.reportPreset;
  if (hrAdminReportSpec_(t)) { refs.reportType.value=t; updateReportControls(); generateReport(); return; }
  "age-50-60" === t ? (refs.reportType.value = "age", updateReportControls(), refs.reportReferenceDate.value = isoToday(), refs.reportAgeMin.value = "50", refs.reportAgeMax.value = "60") : "retiring-2-years" === t ? (refs.reportType.value = "retirement", updateReportControls(), refs.reportFromDate.value = isoToday(), refs.reportToDate.value = toIsoLocal(addYears(new Date, 2))) : "present-strength" === t ? (refs.reportType.value = "strength", updateReportControls(), refs.reportValue.value = "Present") : "present-sensitive" === t ? (refs.reportType.value = "sensitivity", updateReportControls(), refs.reportValue.value = "Sensitive") : "present-non-sensitive" === t ? (refs.reportType.value = "sensitivity", updateReportControls(), refs.reportValue.value = "Non-Sensitive") : "filtered" === t ? (state.reportPrintColumns = null, refs.reportType.value = "filtered", updateReportControls()) : "not-present" === t && (refs.reportType.value = "not-present", updateReportControls()), generateReport()
}

function generateReport(e) {
  e && e.preventDefault();
  if (!state.token || refs.dashboardView.hidden) return;
  hrReportInvalidate_();
  if(!state.attentionEmployeeLoadedAt){showToast("Load the employee directory before generating reports.",true);return;}
  if (hrAdminReportSpec_(refs.reportType.value)) return hrAdminReportGenerate_();
  const t = refs.reportType.value,
    r = parseDate(refs.reportReferenceDate.value) || new Date,
    s = Number(refs.reportAgeMin.value),
    o = Number(refs.reportAgeMax.value),
    i = parseDate(refs.reportFromDate.value),
    n = parseDate(refs.reportToDate.value),
    a = refs.reportValue.value,
    l = refs.reportTextValue.value.trim().toLocaleLowerCase();
  if ("age" === t && (!Number.isFinite(s) || !Number.isFinite(o) || s < 0 || o > 100 || s > o)) return void showToast("Enter a valid age range from 0 to 100. Minimum age cannot exceed maximum age.", !0);
  if (Object.prototype.hasOwnProperty.call(DATE_REPORTS, t) && i && n && i > n) return void showToast("The From date cannot be after the To date.", !0);
  let d = ("filtered" === t ? state.filtered : state.employees).filter(e => {
    if ("filtered" === t) return !0;
    if ("age" === t) {
      const t = ageOnDate(e.DoB, r);
      return null != t && t >= s && t <= o
    }
    if (Object.prototype.hasOwnProperty.call(DATE_REPORTS, t)) {
      const r = parseDate(e[DATE_REPORTS[t].field]);
      return Boolean(r && (!i || r >= i) && (!n || r <= n))
    }
    return "strength" === t ? !a || strengthStatus(e) === a : "sensitivity" === t ? isPresentStrengthStatus(strengthStatus(e)) && (!a || sensitivityStatus(e) === a) : "not-present" === t ? !isPresentStrengthStatus(strengthStatus(e)) && "Not set" !== strengthStatus(e) : "group" === t ? !a || String(e.Grp || "") === a : "category" === t ? !a || String(e.Cat || "") === a : "designation" !== t || (!l || String(e.Designation || "").toLocaleLowerCase().includes(l))
  });
  d = d.slice(), "filtered" !== t && d.sort((e, s) => {
    if ("age" === t) {
      const t = ageOnDate(e.DoB, r) - ageOnDate(s.DoB, r);
      if (t) return t
    }
    if (Object.prototype.hasOwnProperty.call(DATE_REPORTS, t)) {
      const r = parseDate(e[DATE_REPORTS[t].field]),
        o = parseDate(s[DATE_REPORTS[t].field]);
      if (r && o && r.getTime() !== o.getTime()) return r - o
    }
    return String(e["Employee Name"] || "").localeCompare(String(s["Employee Name"] || ""), void 0, {
      sensitivity: "base"
    })
  });
  const c = describeReport(t, {
    referenceDate: r,
    minimumAge: s,
    maximumAge: o,
    fromDate: i,
    toDate: n,
    selectedValue: a,
    textValue: l
  });
  state.reportRows = d, state.reportColumns = reportColumns(t, r), state.reportTitle = c.title, state.reportCriteria = c.criteria, state.reportType = t, hrReportGeneratedSignature_=hrReportSignature_(), renderReport()
}

function describeReport(e, t) {
  const r = t.selectedValue || "All";
  if ("age" === e) return {
    title: `Employees aged ${t.minimumAge}–${t.maximumAge} on ${formatDate(toIsoLocal(t.referenceDate))}`,
    criteria: "Age is calculated from Date of Birth on the selected reference date. Both ages are included."
  };
  if (Object.prototype.hasOwnProperty.call(DATE_REPORTS, e)) {
    const r = reportPeriod(t.fromDate, t.toDate);
    return {
      title: `${DATE_REPORTS[e].title} ${r.title}`,
      criteria: `${DATE_REPORTS[e].field}: ${r.criteria}. Both boundary dates are included.`
    }
  }
  return "strength" === e ? {
    title: "All" === r ? "Employees by strength status" : `${r} employees`,
    criteria: "All" === r ? "All strength statuses are included." : `Strength Status is ${r}.`
  } : "sensitivity" === e ? {
    title: "All" === r ? "Present employees by post sensitivity" : `Present employees on ${r.toLowerCase()} posts`,
    criteria: "All" === r ? "All present employees are included, grouped by Post Sensitivity." : `Strength Status is Present and Post Sensitivity is ${r}.`
  } : "filtered" === e ? {
    title: state.savedOrderRestored ? "Saved Filter Employee Report" : "Filtered Employee Report",
    criteria: currentFilterCriteria()
  } : "not-present" === e ? {
    title: "Relieved, transferred and retired employees",
    criteria: "Employees not forming part of present strength, based on Strength Status."
  } : "group" === e ? {
    title: "All" === r ? "Group-wise employee report" : `${r} employees`,
    criteria: "All" === r ? "All employee groups are included." : `Employee group is ${r}.`
  } : "category" === e ? {
    title: "All" === r ? "Category-wise employee report" : `${r} category employees`,
    criteria: "All" === r ? "All employee categories are included." : `Employee category is ${r}.`
  } : "designation" === e ? {
    title: t.textValue ? `Employees with designation containing “${refs.reportTextValue.value.trim()}”` : "Designation-wise employee report",
    criteria: t.textValue ? "Designation contains the entered text." : "All designations are included."
  } : {
    title: "Complete employee list",
    criteria: "All employee records are included."
  }
}

function reportPeriod(e, t) {
  return e && t ? {
    title: `from ${formatDate(toIsoLocal(e))} to ${formatDate(toIsoLocal(t))}`,
    criteria: `${formatDate(toIsoLocal(e))} to ${formatDate(toIsoLocal(t))}`
  } : e ? {
    title: `on or after ${formatDate(toIsoLocal(e))}`,
    criteria: `On or after ${formatDate(toIsoLocal(e))}`
  } : t ? {
    title: `up to ${formatDate(toIsoLocal(t))}`,
    criteria: `Up to ${formatDate(toIsoLocal(t))}`
  } : {
    title: "for all recorded dates",
    criteria: "All recorded dates"
  }
}

function reportColumnCatalog(e, t) {
  const adminSpec = hrAdminReportSpec_(e);
  if (adminSpec) return [{key:"Sl No.",label:"Sl No.",get:(row,index)=>index+1}, ...adminSpec.headers.map((label,index)=>({key:"admin-"+e+"-"+index,label,get:row=>row.cells[index]}))];
  const r = {
      key: "Sl No.",
      label: "Sl No.",
      get: (e, t) => t + 1
    },
    s = {
      label: "Employee Name",
      get: e => e["Employee Name"] || ""
    },
    o = {
      label: "Employee Code",
      get: e => e["Employee Code"] || ""
    },
    i = {
      label: "Designation",
      get: e => e.Designation || ""
    },
    n = {
      label: "Group",
      get: e => e.Grp || ""
    },
    a = {
      label: "Category",
      get: e => e.Cat || ""
    },
    l = {
      label: "Date of Birth",
      get: e => formatDate(e.DoB || "")
    },
    d = {
      label: "Date of Retirement",
      get: e => formatDate(e.DoR || "")
    },
    c = {
      label: "Strength Status",
      get: e => strengthStatus(e)
    },
    u = {
      label: "Post Sensitivity",
      get: e => sensitivityStatus(e)
    },
    m = {
      label: "Relieving / Exit Date",
      get: e => formatDate(e["Relieving Date"] || "")
    },
    p = {
      label: "Current Age",
      get: e => {
        const t = ageOnDate(e.DoB, new Date);
        return null == t ? "" : t
      }
    };
  if ("age" === e) {
    return [r, s, o, i, n, u, l, {
      label: `Age on ${formatDate(toIsoLocal(t))}`,
      get: e => ageOnDate(e.DoB, t)
    }, d, c]
  }
  if (Object.prototype.hasOwnProperty.call(DATE_REPORTS, e)) {
    const t = DATE_REPORTS[e].field;
    return [r, s, o, i, n, u, {
      label: detailLabel(t),
      get: e => formatDate(e[t] || "")
    }, c, "relieving" === e ? d : m]
  }
  return "sensitivity" === e ? [r, s, o, i, n, a, u, c] : "filtered" === e ? dashboardFullColumnCatalog() : [r, s, o, i, n, a, u, l, p, d, c, m]
}

function dashboardFullColumnCatalog() {
  const e = new Set(["DoB", "DoR", "DoJ Govt", "DoJ in Current Office", "Relieving Date"]);
  return frozenColumnsFirst(state.columns).map(t => ({
    key: t,
    label: columnLabel(t),
    get: (r, s) => {
      if ("Sl No." === t) return s + 1;
      if ("Strength Status" === t) return strengthStatus(r);
      if ("Post Sensitivity" === t) return sensitivityStatus(r);
      const o = null == r[t] ? "" : r[t];
      return e.has(t) ? formatDate(o) : o
    }
  }))
}

function reportColumns(e, t) {
  const r = reportColumnCatalog(e, t);
  if (Array.isArray(state.reportPrintColumns)) {
    if (0 === state.reportPrintColumns.length) return [];
    const s = new Set(state.reportPrintColumns),
      o = r.filter(e => s.has(e.label));
    if (o.length) return o
  }
  return r
}

function renderReportPrintColumnsOptions() {
  if (!refs.reportPrintColumnsOptions) return;
  const e = reportColumnCatalog(refs.reportType.value, parseDate(refs.reportReferenceDate.value) || new Date),
    t = new Set(effectiveReportPrintColumnLabels(e));
  refs.reportPrintColumnsOptions.innerHTML = e.map(e => `<label><input type="checkbox" value="${escapeAttribute(e.label)}"${t.has(e.label)?" checked":""}><span>${escapeHtml(e.label)}</span></label>`).join(""), updateReportPrintColumnsSummary(e)
}

function effectiveReportPrintColumnLabels(e) {
  if (Array.isArray(state.reportPrintColumns)) {
    if (0 === state.reportPrintColumns.length) return [];
    const t = new Set(e.map(e => e.label)),
      r = state.reportPrintColumns.filter(e => t.has(e));
    if (r.length) return r
  }
  return e.map(e => e.label)
}

function updateReportPrintColumnsSummary(e) {
  if (!refs.reportPrintColumnsSummary) return;
  const t = e || reportColumnCatalog(refs.reportType.value, parseDate(refs.reportReferenceDate.value) || new Date),
    r = effectiveReportPrintColumnLabels(t).length,
    s = t.length,
    o = Array.isArray(state.reportPrintColumns) && 0 === state.reportPrintColumns.length;
  refs.reportPrintColumnsSummary.textContent = o ? "No columns selected — choose at least one to print" : Array.isArray(state.reportPrintColumns) ? `${r} of ${s} columns selected` : `Using default columns (${r})`, refs.reportPrintColumnsSummary.classList.toggle("is-warning", o)
}

function handleReportPrintColumnsChange() {
  if (!refs.reportPrintColumnsOptions) return;
  const e = [...refs.reportPrintColumnsOptions.querySelectorAll('input[type="checkbox"]:checked')].map(e => e.value);
  state.reportPrintColumns = e, updateReportPrintColumnsSummary(), generateReport()
}

function selectAllReportPrintColumns() {
  const e = reportColumnCatalog(refs.reportType.value, parseDate(refs.reportReferenceDate.value) || new Date);
  state.reportPrintColumns = e.map(e => e.label), renderReportPrintColumnsOptions(), generateReport()
}

function deselectAllReportPrintColumns() {
  state.reportPrintColumns = [], renderReportPrintColumnsOptions(), generateReport()
}

function resetReportPrintColumns() {
  state.reportPrintColumns = null, renderReportPrintColumnsOptions(), generateReport()
}

function renderReport() {
  if(!hrReportIsCurrent_()){hrReportInvalidate_();return;}
  const xlsx=document.getElementById("hrReportXlsx");if(xlsx)xlsx.disabled=!state.reportRows.length||!state.reportColumns.length;
  const e = state.reportRows.length,
    t = 0 === state.reportColumns.length;
  refs.reportTitle.textContent = state.reportTitle, refs.reportCriteria.textContent = state.reportCriteria, refs.reportCount.textContent = `${e.toLocaleString("en-IN")} ${hrAdminReportSpec_(state.reportType)?"record"+(e===1?"":"s"):"employee"+(e===1?"":"s")}`, refs.reportGeneratedAt.textContent = `Generated ${new Intl.DateTimeFormat("en-IN",{dateStyle:"medium",timeStyle:"short"}).format(new Date)}`, refs.reportTableHead.innerHTML = state.reportColumns.map(e => `<th class="${reportColumnClass(e.key||e.label)}" data-report-column-key="${escapeAttribute(e.key||e.label)}">${escapeHtml(e.label)}</th>`).join(""), refs.reportTableBody.innerHTML = state.reportRows.map((e, t) => `<tr>${state.reportColumns.map(r=>{const s=r.get(e,t),o=null==s||""===s?"—":s,i=r.key||r.label,n=reportColumnClass(i),c=escapeAttribute(i);return"Post Sensitivity"===i?`<td class="${n}" data-report-column-key="${c}"><span class="badge sensitivity ${sensitivityClass(o)}">${escapeHtml(o)}</span></td>`:"Strength Status"===i?`<td class="${n}" data-report-column-key="${c}"><span class="badge strength ${strengthClass(o)}">${escapeHtml(o)}</span></td>`:`<td class="${n}" data-report-column-key="${c}">${escapeHtml(o)}</td>`}).join("")}</tr>`).join(""), setupReportColumnResizeHandles(), applySavedReportColumnWidths(), refs.reportTableWrap.hidden = 0 === e || t, refs.reportEmptyState.hidden = 0 !== e && !t, refs.reportEmptyTitle.textContent = t ? "No columns selected" : hrAdminReportSpec_(state.reportType) ? "No matching records in available sources" : "No employees match this report", refs.reportEmptyHint.textContent = t ? 'Open "Columns to print" above and check at least one column.' : "Change the selected dates or filters and generate the report again.", refs.reportExportButton.disabled = 0 === e || t, refs.reportPrintButton.disabled = 0 === e || t, refs.reportFooterSummary.textContent = t ? "Select at least one column to print" : e ? `${e.toLocaleString("en-IN")} matching ${hrAdminReportSpec_(state.reportType)?"record"+(e===1?"":"s"):"employee"+(e===1?"":"s")} ready to print` : "No matching records", applyReportAlignment()
}

function reportColumnClass(e) {
  return "Post Sensitivity" === e ? "report-sensitivity-column" : "Strength Status" === e ? "report-strength-column" : ""
}

function exportReportCsv() {
  if (!state.token || refs.dashboardView.hidden || !refs.reportDialog.open || !hrReportIsCurrent_() || !state.reportRows.length || !state.reportColumns.length) return;
  const e = [state.reportColumns.map(e => e.label)].concat(state.reportRows.map((e, t) => state.reportColumns.map(r => r.get(e, t)))).map(e => e.map(hrAdminCsvSafe_).join(",")).join("\r\n"),
    t = state.reportType.replace(/[^a-z0-9]+/gi, "_");
  downloadBlob(new Blob(["\ufeff" + e], {
    type: "text/csv;charset=utf-8"
  }), `ADG_HR_Report_${t}_${isoToday()}.csv`), showToast(`Exported ${state.reportRows.length} report row(s).`)
}

function printReport() {
  state.token && !refs.dashboardView.hidden && refs.reportDialog.open && hrReportIsCurrent_() && state.reportColumns.length && state.reportRows.length && (applyPrintOrientation(), refs.reportGeneratedAt.textContent = `Printed ${new Intl.DateTimeFormat("en-IN",{dateStyle:"medium",timeStyle:"short"}).format(new Date)}`, document.body.classList.add("printing-report"), window.print())
}

function ageOnDate(e, t) {
  const r = parseDate(e),
    s = t instanceof Date ? t : parseDate(t);
  if (!r || !s || r > s) return null;
  let o = s.getFullYear() - r.getFullYear();
  return (s.getMonth() < r.getMonth() || s.getMonth() === r.getMonth() && s.getDate() < r.getDate()) && (o -= 1), o >= 0 ? o : null
}

function addYears(e, t) {
  const r = new Date(e.getFullYear() + t, e.getMonth(), e.getDate());
  return r.getMonth() !== e.getMonth() && r.setDate(0), r
}

function handleTableAction(e) {
  const t = e.target.closest("[data-action]");
  if (t) {
    if ("admin" !== state.role) return;
    const e = findEmployee(t.dataset.code);
    if (!e) return;
    return "move-up" === t.dataset.action && moveFilteredEmployee(t.dataset.code, -1), "move-down" === t.dataset.action && moveFilteredEmployee(t.dataset.code, 1), "inline-edit" === t.dataset.action && beginInlineEdit(e), "inline-work" === t.dataset.action && openInlinePendingWork(e, t.closest("tr")), "inline-save" === t.dataset.action && saveInlineEmployee(t.dataset.code, t.closest("tr"), t), "inline-cancel" === t.dataset.action && cancelInlineEdit(), "edit" === t.dataset.action && openEmployeeDialog(e), void("delete" === t.dataset.action && deleteEmployee(e))
  }
  const r = e.target.closest("[data-employee-code]");
  r && !e.target.closest("input, select, textarea") && openEmployeeDetails(findEmployee(r.dataset.employeeCode))
}

function handleTableKeydown(e) {
  if (!["Enter", " "].includes(e.key) || e.target.closest("button, input, select, textarea")) return;
  const t = e.target.closest("[data-employee-code]");
  t && (e.preventDefault(), openEmployeeDetails(findEmployee(t.dataset.employeeCode)))
}

function beginInlineEdit(e) {
  const t = String(e["Employee Code"] || "");
  if (state.inlineEditCode && state.inlineEditCode !== t && !confirm("Discard the unsaved changes in the other row?")) return;
  state.inlineEditCode = t, renderTable();
  const r = refs.tableBody.querySelector(`[data-employee-code="${cssEscape(t)}"]`),
    s = r && r.querySelector("input, select");
  s && s.focus()
}

function cancelInlineEdit() {
  state.inlineEditCode = "", renderTable(), showToast("Row changes discarded.")
}

function handleInlineFieldChange(e) {
  const t = e.target.closest("[data-inline-field]");
  if (!t) return;
  const r = t.closest("tr");
  if (r) {
    if ("Strength Status" === t.dataset.inlineField) {
      const e = r.querySelector('[data-inline-field="Relieving Date"]');
      if (e) {
        const r = !isPresentStrengthStatus(t.value);
        e.disabled = !r, e.required = r, r || (e.value = "")
      }
    }
    if ("DoB" === t.dataset.inlineField) {
      const e = r.querySelector('[data-inline-calculated="AGE"]');
      e && (e.textContent = calculateAge(t.value) || "—")
    }
  }
}

function inlineEmployeeValue(e, t, r) {
  if (!r) return "";
  const s = e && e.querySelector(`[data-inline-field="${cssEscape(r)}"]`);
  return String(s ? s.value || "" : t && t[r] || "")
}

function setInlineEmployeeValue(e, t, r) {
  if (!e || !t) return null;
  let s = e.querySelector(`[data-inline-field="${cssEscape(t)}"]`);
  return s || (s = document.createElement("input"), s.type = "hidden", s.dataset.inlineField = t, (e.querySelector(".inline-actions") || e.lastElementChild || e).appendChild(s)), s.value = String(r || ""), s.classList.contains("inline-long-text") && (s.style.height = "auto", s.style.height = `${s.scrollHeight}px`), s
}

function openInlinePendingWork(e, t) {
  const r = pendingWorkColumnKey();
  if (!r || !t) return void showToast("Add a custom column named Pending Work or Pending Works first.", !0);
  const s = pendingWorkItems(inlineEmployeeValue(t, e, r)),
    o = completedWorkHistoryColumnKey(),
    i = o ? completedWorkHistoryItems(inlineEmployeeValue(t, e, o)) : [];
  state.inlineWorkTargetCode = String(e["Employee Code"] || ""), refs.inlineWorkEmployeeName.textContent = e["Employee Name"] || state.inlineWorkTargetCode || "Employee", refs.inlineWorkNote.textContent = s.length ? "Tick every work item that is finished. It will be removed from Pending Works and added to the dated completed history." : "No pending work item is currently entered in this row. Enter one item per line in Pending Works first.", refs.inlineWorkItemList.innerHTML = s.length ? s.map((e, t) => `\n    <label class="pending-work-check-row">\n      <input type="checkbox" data-inline-pending-work-index="${t}">\n      <span>${escapeHtml(e)}</span>\n    </label>\n  `).join("") : '<p class="pending-work-archive-empty">No unfinished work is recorded in this row.</p>', refs.inlineWorkHistoryCount.textContent = `${i.length} hidden item${1===i.length?"":"s"}`, refs.inlineWorkHistoryList.innerHTML = i.length ? `<ol>${i.map(e=>`<li>${escapeHtml(e)}</li>`).join("")}</ol>` : '<p class="pending-work-archive-empty">No completed work has been archived.</p>', refs.inlineWorkError.textContent = "", updateInlineMoveWorkButton(), refs.inlineWorkDialog.showModal()
}

function updateInlineMoveWorkButton() {
  const e = refs.inlineWorkItemList.querySelectorAll("[data-inline-pending-work-index]:checked").length;
  refs.inlineMoveWorkButton.disabled = 0 === e, refs.inlineMoveWorkButton.textContent = e ? `✓ Move ${e} selected into completed` : "✓ Move selected into completed"
}
async function moveInlineSelectedWork() {
  const e = state.inlineWorkTargetCode,
    t = findEmployee(e),
    r = refs.tableBody.querySelector(`[data-employee-code="${cssEscape(e)}"]`),
    s = pendingWorkColumnKey(),
    o = new Set([...refs.inlineWorkItemList.querySelectorAll("[data-inline-pending-work-index]:checked")].map(e => Number(e.dataset.inlinePendingWorkIndex)));
  if (t && r && state.inlineEditCode === e && s && o.size) {
    setButtonBusy(refs.inlineMoveWorkButton, !0, "Moving…"), refs.inlineWorkError.textContent = "";
    try {
      const e = await ensureCompletedWorkHistoryColumn(),
        i = pendingWorkItems(inlineEmployeeValue(r, t, s)),
        n = i.filter((e, t) => o.has(t)),
        a = i.filter((e, t) => !o.has(t));
      if (!n.length) throw new Error("Choose at least one current Pending Works item.");
      const l = formatDate(isoToday()),
        d = n.map(e => `Completed on ${l} — ${e}`),
        c = completedWorkHistoryItems(inlineEmployeeValue(r, t, e)),
        u = d.concat(c).join("\n");
      if (u.length > 500) throw new Error("Legacy history is full. No work was removed. Use the permanent Pending Work Centre archive after the backend is upgraded.");
      setInlineEmployeeValue(r, s, a.join("\n")), setInlineEmployeeValue(r, e, u);
      const m = r.querySelector('[data-action="inline-work"]');
      m && (m.textContent = `Moved ${n.length} · Save row`, m.classList.add("has-work-draft")), refs.inlineWorkDialog.close(), showToast(`${n.length} finished work item${1===n.length?"":"s"} moved in this filtered row. Choose Save to keep the change.`)
    } catch (e) {
      refs.inlineWorkError.textContent = friendlyError(e)
    } finally {
      setButtonBusy(refs.inlineMoveWorkButton, !1, "✓ Move selected into completed"), updateInlineMoveWorkButton()
    }
  } else refs.inlineWorkError.textContent = "The filtered row is no longer available. Close this window and choose Edit filtered row again."
}
async function saveInlineEmployee(e, t, r) {
  if (!t || state.role !== "admin" || !state.token || refs.dashboardView.hidden || r?.disabled) return;
  const s = [...t.querySelectorAll("[data-inline-field]")],
    o = s.find(e => !e.checkValidity());
  if (o) return void o.reportValidity();
  const i = findEmployee(e);
  if (!i) return void showToast("The employee record is no longer available. Refresh and try again.", !0);
  const n = {};
  if (state.columns.forEach(e => {
      n[e] = null == i[e] ? "" : String(i[e])
    }), s.forEach(e => {
      n[e.dataset.inlineField] = e.value.trim()
    }), n["Employee Name"] && n["Employee Code"]) {
    if (isPresentStrengthStatus(n["Strength Status"]) && (n["Relieving Date"] = ""), !isPresentStrengthStatus(n["Strength Status"]) && !n["Relieving Date"]) {
      showToast("Relieving date is required for relieved, transferred or retired employees, including Other Office statuses.", !0);
      const e = t.querySelector('[data-inline-field="Relieving Date"]');
      return void(e && e.focus())
    }
    setButtonBusy(r, !0, "Saving…");
    try {
      await apiRequest("saveEmployee", {
        employee: n,
        originalEmployeeCode: e
      }), state.inlineEditCode = "", showToast("Employee row updated."), await loadEmployees()
    } catch (e) {
      showToast(friendlyError(e), !0)
    } finally {
      r.isConnected && setButtonBusy(r, !1, "Save")
    }
  } else showToast("Employee name and employee code are required.", !0)
}
async function openWorkDiary() {
  refs.diaryEntryError.textContent = "", refs.diaryEmployeeSuggestions.innerHTML = state.employees.map(e => `<option value="${escapeAttribute(e["Employee Name"]||e["Employee Code"]||"")}"></option>`).join(""), refs.diaryEntryDate.value || (refs.diaryEntryDate.value = (new Date).toISOString().slice(0, 10)), refs.workDiaryDialog.open || refs.workDiaryDialog.showModal();
  try {
    const e = await apiRequest("getDiaryEntries", {});
    state.diaryEntries = Array.isArray(e.entries) ? e.entries : [], populateDiaryFilters(), renderDiaryEntries()
  } catch (e) {
    refs.diaryEntryError.textContent = friendlyError(e)
  }
}

function scheduleLeftPanelCountsLoad() {
  clearTimeout(state.leftPanelCountsLoadTimer), state.leftPanelCountsLoadTimer = window.setTimeout(() => {
    state.leftPanelCountsLoadTimer = 0, loadLeftPanelCounts().catch(() => {})
  }, 280)
}

async function loadLeftPanelCounts() {
  if (!state.token) return;
  const [e, t] = await Promise.allSettled([apiRequest("getDiaryEntries", {}), apiRequest("getFileRecords", {})]);
  "fulfilled" === e.status && Array.isArray(e.value.entries) && (state.diaryEntries = e.value.entries), "fulfilled" === t.status && Array.isArray(t.value.records) && (state.fileRecords = t.value.records), refs.workDiaryCount && (refs.workDiaryCount.textContent = String(state.diaryEntries.length)), refs.fileRegisterCount && (refs.fileRegisterCount.textContent = String(state.fileRecords.length)), renderSidebarQuickDiaryList()
}

function populateDiaryFilters() {
  refs.workDiaryCount && (refs.workDiaryCount.textContent = String(state.diaryEntries.length));
  const e = [...new Set(state.diaryEntries.map(e => String(e.entryDate || "").slice(0, 7)).filter(Boolean))].sort().reverse(),
    y = [...new Set(state.diaryEntries.map(e => String(e.entryDate || "").slice(0, 4)).filter(Boolean))].sort().reverse(),
    t = ["General Work","Important","Monthly","Learning","Follow-up",...new Set(state.diaryEntries.map(e=>e.category).filter(x=>x&&!["General Work","Learning/Knowledge"].includes(x)))],
    r = [...new Set(state.diaryEntries.map(e => e.source).filter(Boolean))].sort(),
    s = refs.diaryMonthFilter.value,
    y0 = refs.diaryYearFilter.value,
    o = refs.diaryCategoryFilter.value,
    i = refs.diarySourceFilter.value;
  refs.diaryMonthFilter.innerHTML = '<option value="">All months</option>' + e.map(e => `<option value="${escapeAttribute(e)}">${escapeHtml(new Date(`${e}-01T00:00:00`).toLocaleDateString("en-IN",{month:"long",year:"numeric"}))}</option>`).join(""), refs.diaryYearFilter.innerHTML = '<option value="">All years</option>' + y.map(e => `<option value="${escapeAttribute(e)}">${escapeHtml(e)}</option>`).join(""), refs.diaryCategoryFilter.innerHTML = '<option value="">All categories</option>' + t.map(e => `<option>${escapeHtml(e)}</option>`).join(""), refs.diarySourceFilter.innerHTML = '<option value="">All sources</option>' + r.map(e => `<option>${escapeHtml(e)}</option>`).join(""), e.includes(s) && (refs.diaryMonthFilter.value = s), y.includes(y0) && (refs.diaryYearFilter.value = y0), t.includes(o) && (refs.diaryCategoryFilter.value = o), r.includes(i) && (refs.diarySourceFilter.value = i)
}

function diaryFilteredEntries() {
  const e = refs.diarySearch.value.trim().toLowerCase(),
    t = refs.diaryMonthFilter.value,
    y = refs.diaryYearFilter.value,
    r = refs.diaryCategoryFilter.value,
    s = refs.diarySourceFilter.value;
  return state.diaryEntries.filter(o => !(t && !String(o.entryDate).startsWith(t)) && !(y && !String(o.entryDate).startsWith(y)) && ((!r || hrDiaryMatchesCategory_(o,r)) && ((!s || o.source === s) && (!("learning" === state.diaryView && !o.learning) && !(e && ![o.title, o.details, o.category, o.tags, o.relatedEmployee, o.source, o.createdBy].join(" ").toLowerCase().includes(e))))))
}

function renderDiaryEntries() {
  document.querySelectorAll("[data-diary-view]").forEach(e => e.classList.toggle("active", e.dataset.diaryView === state.diaryView));
  const isCal = "calendar" === state.diaryView;
  if (refs.diaryCalendarWrap && (refs.diaryCalendarWrap.hidden = !isCal), refs.diaryEntryList.hidden = isCal, isCal) return refs.diaryEmptyState.hidden = !0, refs.diaryLearningCount.textContent = `${state.diaryEntries.filter(e=>e.learning).length} learnings`, refs.diaryResultSummary.textContent = "Browse by date", void renderDiaryCalendar();
  let e = diaryFilteredEntries();
  if ("recent" === state.diaryView && (e = e.slice(0, Number(refs.diaryRecentLimit.value) || 5)), refs.diaryLearningCount.textContent = `${state.diaryEntries.filter(e=>e.learning).length} learnings`, refs.diaryResultSummary.textContent = "recent" === state.diaryView ? `Latest ${e.length} entries` : `${e.length} matching entries`, refs.diaryEmptyState.hidden = e.length > 0, "monthly" === state.diaryView) {
    const t = e.reduce((e, t) => {
      const r = String(t.entryDate).slice(0, 7) || "Undated";
      return (e[r] || (e[r] = [])).push(t), e
    }, {});
    refs.diaryEntryList.innerHTML = Object.entries(t).map(([e, t]) => `<section class="diary-group"><h3>${escapeHtml("Undated"===e?e:new Date(`${e}-01T00:00:00`).toLocaleDateString("en-IN",{month:"long",year:"numeric"}))}<span>${t.length}</span></h3>${t.map(diaryEntryMarkup).join("")}</section>`).join("")
  } else if ("daily" === state.diaryView) {
    const t = e.reduce((e, t) => {
      const r = t.entryDate || "Undated";
      return (e[r] || (e[r] = [])).push(t), e
    }, {});
    refs.diaryEntryList.innerHTML = Object.entries(t).map(([e, t]) => `<section class="diary-group"><h3>${escapeHtml("Undated"===e?e:formatDate(e))}<span>${t.length}</span></h3>${t.map(diaryEntryMarkup).join("")}</section>`).join("")
  } else refs.diaryEntryList.innerHTML = e.map(diaryEntryMarkup).join("")
}

function renderDiaryCalendar() {
  if (!refs.diaryCalendarGrid) return;
  const [e, t] = state.diaryCalendarMonth.split("-").map(Number),
    r = new Date(e, t - 1, 1),
    s = new Date(e, t, 0).getDate(),
    o = r.getDay(),
    i = {};
  state.diaryEntries.forEach(e => {
    e.entryDate && (i[e.entryDate] || (i[e.entryDate] = [])).push(e)
  }), refs.diaryCalMonthLabel.textContent = r.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric"
  });
  const n = isoToday(),
    a = [];
  for (let r = 0; r < o; r++) a.push('<span class="diary-cal-cell empty"></span>');
  for (let o = 1; o <= s; o++) {
    const l = `${e}-${String(t).padStart(2,"0")}-${String(o).padStart(2,"0")}`,
      d = (i[l] || []).length,
      c = l === n,
      u = l === state.diaryCalendarSelectedDate;
    a.push(`<button type="button" class="diary-cal-cell${d?" has-entries":""}${c?" is-today":""}${u?" is-selected":""}" data-cal-date="${l}">${o}${d?`<b>${d}</b>`:""}</button>`)
  }
  refs.diaryCalendarGrid.innerHTML = a.join(""), renderDiaryCalendarDayEntries()
}

function renderDiaryCalendarDayEntries() {
  if (!state.diaryCalendarSelectedDate) return void(refs.diaryCalendarDayEntries.innerHTML = '<p class="sticky-empty">Click a date above to see that day\'s entries.</p>');
  const e = state.diaryEntries.filter(e => e.entryDate === state.diaryCalendarSelectedDate);
  refs.diaryCalendarDayEntries.innerHTML = e.length ? `<h4>${escapeHtml(formatDate(state.diaryCalendarSelectedDate))} · ${e.length} entr${1===e.length?"y":"ies"}</h4>${e.map(diaryEntryMarkup).join("")}` : `<p class="sticky-empty">No entries on ${escapeHtml(formatDate(state.diaryCalendarSelectedDate))}.</p>`
}

function changeDiaryCalendarMonth(e) {
  const [t, r] = state.diaryCalendarMonth.split("-").map(Number),
    s = new Date(t, r - 1 + e, 1);
  state.diaryCalendarMonth = `${s.getFullYear()}-${String(s.getMonth()+1).padStart(2,"0")}`, renderDiaryCalendar()
}

function handleDiaryCalendarClick(e) {
  const t = e.target.closest("[data-cal-date]");
  t && (state.diaryCalendarSelectedDate = state.diaryCalendarSelectedDate === t.dataset.calDate ? "" : t.dataset.calDate, renderDiaryCalendar())
}

function highlightDiaryText(e, t) {
  const r = escapeHtml(e || "");
  if (!t) return r;
  const s = escapeHtml(t).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return r.replace(new RegExp(`(${s})`, "gi"), '<mark class="diary-search-hit">$1</mark>')
}

function diaryEntryMarkup(e) {
  const t = "admin" === state.role || e.createdBy === state.username,
    n = refs.diarySearch ? refs.diarySearch.value.trim() : "",
    i = "Personal" === e.category,
    r = `${e.learning?'<span class="diary-badge learning">💡 Learning</span>':""}${i?'<span class="diary-badge personal">🏠 Personal</span>':""}${e.important?'<span class="diary-badge important">★ Important</span>':""}${hrDiaryFlag_(e.tags,"monthly-highlight")?'<span class="diary-badge important">Monthly</span>':""}${hrDiaryFlag_(e.tags,"needs-follow-up")?'<span class="diary-badge source">Follow-up</span>':""}<span class="diary-badge source">${escapeHtml(e.source||"Manual")}</span>`,
    a = e.details && e.details !== e.title;
  return `<article class="diary-card${e.important?" is-important":""}${e.learning?" is-learning-entry":""}${i?" is-personal-entry":""}"><header><time>${escapeHtml(formatDate(e.entryDate))}</time><div>${r}</div></header><h4>${highlightDiaryText(e.title,n)}</h4>${a?`<p>${highlightDiaryText(e.details,n)}</p>`:""}<div class="diary-meta">${e.category?`<span>${escapeHtml(e.category)}</span>`:""}${e.tags?`<span># ${escapeHtml(e.tags)}</span>`:""}${e.relatedEmployee?`<span>👤 ${escapeHtml(e.relatedEmployee)}</span>`:""}${e.createdBy?`<span>By ${escapeHtml(e.createdBy)}</span>`:""}</div><footer>${e.link?`<a href="${escapeAttribute(e.link)}" target="_blank" rel="noopener">🔗 Open link ↗</a>`:"<span></span>"}${t?`<div><button type="button" data-edit-diary="${escapeAttribute(e.id)}">Edit</button><button type="button" class="delete" data-delete-diary="${escapeAttribute(e.id)}">Delete</button></div>`:""}</footer></article>`
}
function hrDiaryFlag_(tags, name) { return String(tags || "").split(",").some(x => x.trim().toLowerCase() === name); }
function hrDiaryDueFromTags_(tags){const m=String(tags||"").match(/(?:^|,)\s*(?:follow-up-due|planned-for):(\d{4}-\d{2}-\d{2})(?:\s*,|$)/i);return m?m[1]:"";}
function hrUpdateFollowupDates_(){
 const fullCheckbox=refs.diaryEntryFollowUp||document.getElementById("diaryEntryFollowUp");
 const fullRow=refs.diaryEntryDueRow||document.getElementById("diaryEntryDueRow");
 const fullDate=refs.diaryEntryDueDate||document.getElementById("diaryEntryDueDate");
 const quickCheckbox=refs.sidebarQuickDiaryForm?.elements.namedItem("quickFollow")||document.querySelector('#sidebarQuickDiaryForm input[name="quickFollow"]');
 const quickRow=refs.sidebarQuickDiaryDueRow||document.getElementById("sidebarQuickDiaryDueRow");
 const quickDate=refs.sidebarQuickDiaryDueDate||document.getElementById("sidebarQuickDiaryDueDate");
 const full=!!fullCheckbox?.checked,quick=!!quickCheckbox?.checked;
 if(fullRow){fullRow.hidden=!full;fullRow.style.display=full?"flex":"none";}
 if(fullDate)fullDate.disabled=!full;
 if(quickRow){quickRow.hidden=!quick;quickRow.style.display=quick?"flex":"none";}
 if(quickDate)quickDate.disabled=!quick;
 const fullCaption=document.getElementById("diaryEntryDueCaption"),quickCaption=document.getElementById("sidebarQuickDiaryDueCaption");
 if(fullCaption)fullCaption.textContent="Follow-up due (optional)";
 if(quickCaption)quickCaption.textContent="Follow-up due (optional)";
}
/* Delegated fallback for forms with dynamic or delayed initialization. */
document.addEventListener("change",event=>{
 const target=event.target;
 if(target?.id==="diaryEntryFollowUp"||target?.name==="quickFollow")hrUpdateFollowupDates_();
});
function hrDiaryMarkingTags_(tags,monthly,followUp,learning,dueDate="",planning=false){
 const reserved=["monthly-highlight","needs-follow-up","mark-learning"]; // Retain existing planning tags on edits of older records.
 const parts=String(tags||"").split(",").map(x=>x.trim()).filter(Boolean).filter(x=>!reserved.includes(x.toLowerCase())&&!/^follow-up-due:\d{4}-\d{2}-\d{2}$/i.test(x));
 if(monthly)parts.push("monthly-highlight");
 if(followUp)parts.push("needs-follow-up");
 if(planning)parts.push("needs-planning");
 if(learning)parts.push("mark-learning");
 if((followUp||planning)&&/^\d{4}-\d{2}-\d{2}$/.test(dueDate))parts.push((followUp?"follow-up-due:":"planned-for:")+dueDate);
 return [...new Set(parts)].join(", ").slice(0,300);
}
function hrDiaryMatchesCategory_(r,c){if(!c)return true;const tags=String(r.tags||"").toLowerCase().split(",").map(x=>x.trim());if(c==="Important")return !!r.important;if(c==="Monthly")return tags.includes("monthly-highlight");if(c==="Learning")return !!r.learning||tags.includes("mark-learning")||r.category==="Learning/Knowledge";if(c==="Follow-up")return tags.includes("needs-follow-up")||r.category==="Follow-up";if(c==="Planning")return tags.includes("needs-planning")||r.category==="Planning";if(c==="General Work")return !r.important&&!r.learning&&!tags.some(x=>["monthly-highlight","mark-learning","needs-follow-up","needs-planning"].includes(x))&&["General Work","Work",""].includes(r.category||"");return r.category===c;}
async function saveDiaryEntry(e) {
  e.preventDefault(), refs.diaryEntryError.textContent = "";
  const t = {
    id: state.diaryEditId,
    entryDate: refs.diaryEntryDate.value,
    title: refs.diaryEntryTitle.value.trim(),
    details: refs.diaryEntryDetails.value.trim(),
    category: refs.diaryEntryLearning.checked ? "Learning/Knowledge" : "General Work",
    tags: hrDiaryMarkingTags_(refs.diaryEntryTags.value.trim(), refs.diaryEntryMonthly.checked, refs.diaryEntryFollowUp.checked, refs.diaryEntryLearning.checked, refs.diaryEntryDueDate.value),
    relatedEmployee: refs.diaryEntryEmployee.value.trim(),
    link: "",
    visibility: refs.diaryEntryVisibility.value,
    learning: refs.diaryEntryLearning.checked,
    important: refs.diaryEntryImportant.checked
  };
  setButtonBusy(refs.saveDiaryEntryButton, !0, "Saving…");
  try {
    const e = await apiRequest("saveDiaryEntry", t);
    state.diaryEntries = e.entries || [], resetDiaryForm(), populateDiaryFilters(), renderDiaryEntries(), showToast("Diary entry saved.")
  } catch (e) {
    refs.diaryEntryError.textContent = friendlyError(e)
  } finally {
    setButtonBusy(refs.saveDiaryEntryButton, !1, "Save diary entry")
  }
}

function handleDiaryAction(e) {
  const t = e.target.closest("[data-edit-diary]"),
    r = e.target.closest("[data-delete-diary]");
  t && editDiaryEntry(t.dataset.editDiary), r && deleteDiaryEntry(r.dataset.deleteDiary)
}

function editDiaryEntry(e) {
  const t = state.diaryEntries.find(t => t.id === e);
  t && (state.diaryEditId = e, refs.diaryEntryId.value = e, refs.diaryEntryDate.value = t.entryDate, refs.diaryEntryTitle.value = t.title, refs.diaryEntryDetails.value = t.details, refs.diaryEntryCategory.value = t.category || "General Work", refs.diaryEntryTags.value = t.tags || "", refs.diaryEntryEmployee.value = t.relatedEmployee || "", refs.diaryEntryVisibility.value = t.visibility || "Private", refs.diaryEntryLearning.checked = Boolean(t.learning)||hrDiaryFlag_(t.tags,"mark-learning")||t.category==="Learning/Knowledge", refs.diaryEntryImportant.checked = Boolean(t.important), refs.diaryEntryMonthly.checked = hrDiaryFlag_(t.tags,"monthly-highlight"), refs.diaryEntryFollowUp.checked = hrDiaryFlag_(t.tags,"needs-follow-up"), refs.diaryEntryDueDate.value = hrDiaryDueFromTags_(t.tags), hrUpdateFollowupDates_(), refs.diaryFormHeading.textContent = "Edit diary entry", refs.cancelDiaryEditButton.hidden = !1, updateDiaryTitleCounter(), autoGrowDiaryDetails(), refs.diaryEntryTitle.focus())
}
async function deleteDiaryEntry(e) {
  const t = state.diaryEntries.find(t => t.id === e);
  if (t && confirm(`Delete diary entry “${t.title}”?`)) try {
    const t = await apiRequest("deleteDiaryEntry", {
      id: e
    });
    state.diaryEntries = t.entries || [], populateDiaryFilters(), renderDiaryEntries(), showToast("Diary entry deleted.")
  } catch (e) {
    showToast(friendlyError(e), !0)
  }
}

function resetDiaryForm() {
  state.diaryEditId = "", refs.diaryEntryForm.reset(), hrUpdateFollowupDates_(), refs.diaryEntryDate.value = (new Date).toISOString().slice(0, 10), refs.diaryEntryVisibility.value = "Private", refs.diaryFormHeading.textContent = "New diary entry", refs.cancelDiaryEditButton.hidden = !0, refs.diaryEntryError.textContent = "", updateDiaryTitleCounter(), autoGrowDiaryDetails(), refs.workDiaryDialog.open && setTimeout(() => refs.diaryEntryTitle.focus(), 30)
}

function updateDiaryTitleCounter() {
  refs.diaryTitleCounter && (refs.diaryTitleCounter.textContent = `${refs.diaryEntryTitle.value.length}/140`)
}

function autoGrowDiaryDetails() {
  refs.diaryEntryDetails && (refs.diaryEntryDetails.style.height = "auto", refs.diaryEntryDetails.style.height = `${Math.min(420, Math.max(96, refs.diaryEntryDetails.scrollHeight))}px`)
}

function handleDiaryFormShortcut(e) {
  (e.metaKey || e.ctrlKey) && "Enter" === e.key && (e.preventDefault(), refs.diaryEntryForm.requestSubmit ? refs.diaryEntryForm.requestSubmit() : saveDiaryEntry(new Event("submit", {
    cancelable: !0
  })))
}

function handleDiarySearchInput() {
  refs.diarySearchClear && (refs.diarySearchClear.hidden = !refs.diarySearch.value)
}

function clearDiarySearchOnly() {
  refs.diarySearch.value = "", refs.diarySearchClear.hidden = !0, refs.diarySearch.focus(), renderDiaryEntries()
}

function readSidebarCollapsedPref() {
  try {
    return "1" === localStorage.getItem(SIDEBAR_COLLAPSED_STORAGE_KEY)
  } catch {
    return !1
  }
}

function saveSidebarCollapsedPref(e) {
  try {
    localStorage.setItem(SIDEBAR_COLLAPSED_STORAGE_KEY, e ? "1" : "0")
  } catch {}
}

function isMobileSidebarWidth() {
  return window.innerWidth < 900
}

function initSidebarState() {
  if (!refs.dashboardSidebar) return;
  isMobileSidebarWidth() ? (refs.dashboardSidebar.classList.remove("collapsed"), refs.sidebarToggle.setAttribute("aria-expanded", "false")) : (refs.dashboardSidebar.classList.toggle("collapsed", readSidebarCollapsedPref()), refs.sidebarToggle.setAttribute("aria-expanded", String(!readSidebarCollapsedPref())))
}

function closeMobileSidebar() {
  refs.dashboardSidebar.classList.remove("mobile-open"), refs.sidebarBackdrop.hidden = !0, refs.sidebarToggle.setAttribute("aria-expanded", "false")
}

function toggleSidebar() {
  if (isMobileSidebarWidth()) {
    const e = refs.dashboardSidebar.classList.toggle("mobile-open");
    refs.sidebarBackdrop.hidden = !e, refs.sidebarToggle.setAttribute("aria-expanded", String(e))
  } else {
    const e = refs.dashboardSidebar.classList.toggle("collapsed");
    refs.sidebarToggle.setAttribute("aria-expanded", String(!e)), saveSidebarCollapsedPref(e)
  }
}

function scrollToEmployeeDirectory() {
  const e = document.querySelector(".data-panel");
  e && e.scrollIntoView({
    behavior: "smooth",
    block: "start"
  }), isMobileSidebarWidth() && closeMobileSidebar()
}

function renderSidebarQuickDiaryList() {
  if (!refs.sidebarQuickDiaryList) return;
  const e = refs.sidebarQuickDiarySearch.value.trim().toLowerCase(),
    t = [...state.diaryEntries].sort((e, t) => String(t.entryDate||"").localeCompare(String(e.entryDate||"")) || String(t.createdAt||"").localeCompare(String(e.createdAt||""))),
    r = e ? t.filter(t => [t.title, t.details, t.tags, t.relatedEmployee].join(" ").toLowerCase().includes(e)) : t.slice(0, 5);
  refs.sidebarQuickDiaryList.innerHTML = r.map(e => `<button type="button" class="quick-diary-recent-item${e.learning?" is-learning":""}${"Personal"===e.category?" is-personal":""}" data-quick-diary-recent-open="${escapeAttribute(e.id)}"><span class="quick-diary-recent-header">${e.learning?'<span class="quick-diary-recent-learning-badge" title="Marked as Learning">💡</span>':"Personal"===e.category?'<span class="quick-diary-recent-learning-badge" title="Personal">🏠</span>':""}<span class="quick-diary-recent-date">${escapeHtml(formatDate(e.entryDate))}</span>${e.link?'<span class="quick-diary-recent-link" title="Has a link">🔗</span>':""}</span><span class="quick-diary-recent-title">${escapeHtml(e.title||"Untitled")}</span></button>`).join(""), refs.sidebarQuickDiaryEmpty.hidden = r.length > 0, refs.sidebarQuickDiaryEmpty.textContent = e ? "No matching entries." : "No entries yet."
}

function handleSidebarQuickDiaryListClick(e) {
  const t = e.target.closest("[data-quick-diary-recent-open]");
  t && openWorkDiary().then(() => editDiaryEntry(t.dataset.quickDiaryRecentOpen)).catch(() => {})
}

function printSidebarQuickDiaryList() {
  const e = refs.sidebarQuickDiarySearch.value.trim().toLowerCase(),
    t = [...state.diaryEntries].sort((e, t) => String(t.entryDate||"").localeCompare(String(e.entryDate||"")) || String(t.createdAt||"").localeCompare(String(e.createdAt||""))),
    r = e ? t.filter(t => [t.title, t.details, t.tags, t.relatedEmployee].join(" ").toLowerCase().includes(e)) : t.slice(0, 5);
  if (!r.length) return void showToast("No diary entries to print.", !0);
  refs.diaryPrintTitle.textContent = "Work Diary" + (e ? ` — Search: "${e}"` : " — Last 5 entries"), refs.diaryPrintMeta.textContent = `${r.length} entr${1===r.length?"y":"ies"} · Printed ${new Intl.DateTimeFormat("en-IN",{dateStyle:"medium",timeStyle:"short"}).format(new Date)}`, refs.diaryPrintList.innerHTML = r.map(e => `<article class="diary-print-card"><header><strong>${escapeHtml(formatDate(e.entryDate))}</strong><span>${escapeHtml(e.title||"")}</span></header>${e.details?`<p>${escapeHtml(e.details)}</p>`:""}<footer>${e.category?`<span>${escapeHtml(e.category)}</span>`:""}${e.tags?`<span># ${escapeHtml(e.tags)}</span>`:""}</footer></article>`).join(""), document.body.classList.add("printing-diary"), window.print()
}

function deriveQuickDiaryTitle(e) {
  if (e.length <= 60) return e;
  const t = e.slice(0, 60),
    r = t.lastIndexOf(" ");
  return (r > 20 ? t.slice(0, r) : t) + "…"
}

async function saveSidebarQuickDiaryEntry(e) {
  e.preventDefault(), refs.sidebarQuickDiaryError.textContent = "";
  const t = refs.sidebarQuickDiaryInput.value.trim();
  if (!t) return;
  const form=refs.sidebarQuickDiaryForm,imp=!!form.elements.namedItem("quickImp")?.checked,month=!!form.elements.namedItem("quickMonthly")?.checked,learn=!!form.elements.namedItem("quickLearn")?.checked,follow=!!form.elements.namedItem("quickFollow")?.checked;
  const r = {
    id: "",
    entryDate: isoToday(),
    title: deriveQuickDiaryTitle(t),
    details: t,
    category: learn ? "Learning/Knowledge" : "General Work",
    tags: hrDiaryMarkingTags_("",month,follow,learn,refs.sidebarQuickDiaryDueDate.value),
    relatedEmployee: "",
    link: "",
    visibility: "Private",
    learning: learn,
    important: imp
  }, s = refs.sidebarQuickDiaryForm.querySelector('button[type="submit"]');
  setButtonBusy(s, !0, "…");
  try {
    const e = await apiRequest("saveDiaryEntry", r);
    state.diaryEntries = e.entries || [], refs.sidebarQuickDiaryInput.value = "", refs.sidebarQuickDiaryForm.reset(), hrUpdateFollowupDates_(), refs.workDiaryCount && (refs.workDiaryCount.textContent = String(state.diaryEntries.length)), refs.workDiaryDialog.open && (populateDiaryFilters(), renderDiaryEntries()), renderSidebarQuickDiaryList(), refs.sidebarQuickDiaryInput.focus()
  } catch (e) {
    refs.sidebarQuickDiaryError.textContent = friendlyError(e)
  } finally {
    setButtonBusy(s, !1, "Save")
  }
}

function clearDiaryFilters() {
  refs.diarySearch.value = "", refs.diaryMonthFilter.value = "", refs.diaryYearFilter.value = "", refs.diaryCategoryFilter.value = "", refs.diarySourceFilter.value = "", state.diaryView = "recent", renderDiaryEntries()
}

function printDiaryEntries() {
  let e, n;
  if ("calendar" === state.diaryView) {
    if (state.diaryCalendarSelectedDate) e = state.diaryEntries.filter(e => e.entryDate === state.diaryCalendarSelectedDate), n = [formatDate(state.diaryCalendarSelectedDate)];
    else {
      const t = state.diaryCalendarMonth;
      e = state.diaryEntries.filter(e => String(e.entryDate).startsWith(t)), n = [new Date(`${t}-01T00:00:00`).toLocaleDateString("en-IN", {
        month: "long",
        year: "numeric"
      })]
    }
  } else e = diaryFilteredEntries(), n = [];
  if (!e.length) return void showToast("No diary entries match the current view.", !0);
  if ("calendar" !== state.diaryView) {
    const t = refs.diaryMonthFilter.value,
      r = refs.diaryYearFilter.value,
      s = refs.diaryCategoryFilter.value,
      o = refs.diarySourceFilter.value,
      i = refs.diarySearch.value.trim();
    t ? n.push(new Date(`${t}-01T00:00:00`).toLocaleDateString("en-IN", {
      month: "long",
      year: "numeric"
    })) : r && n.push(`Year ${r}`), s && n.push(s), o && n.push(o), i && n.push(`Search: "${i}"`)
  }
  refs.diaryPrintTitle.textContent = "Work Diary" + (n.length ? ` — ${n.join(" · ")}` : ""), refs.diaryPrintMeta.textContent = `${e.length} entr${1===e.length?"y":"ies"} · Printed ${new Intl.DateTimeFormat("en-IN",{dateStyle:"medium",timeStyle:"short"}).format(new Date)}`, refs.diaryPrintList.innerHTML = e.map(e => `<article class="diary-print-card"><header><strong>${escapeHtml(formatDate(e.entryDate))}</strong><span>${escapeHtml(e.title||"")}</span></header>${e.details?`<p>${escapeHtml(e.details)}</p>`:""}<footer>${e.category?`<span>${escapeHtml(e.category)}</span>`:""}${e.tags?`<span># ${escapeHtml(e.tags)}</span>`:""}${e.relatedEmployee?`<span>👤 ${escapeHtml(e.relatedEmployee)}</span>`:""}</footer></article>`).join(""), document.body.classList.add("printing-diary"), window.print()
}



async function openFileRegister() {
  refs.fileRecordError.textContent = "", refs.fileRegisterDialog.open || refs.fileRegisterDialog.showModal();
  try {
    const recordsResponse = await apiRequest("getFileRecords", {});
    state.fileRecords = recordsResponse.records || [];
    if (state.role === "admin") {
      const settings = await apiRequest("getFileRegisterSettings", {});
      refs.fileRegisterStorageNote.textContent = settings.usesMainSpreadsheet ? "Using the File Register tab in the HR spreadsheet." : "Connected to a separate Google Sheet.";
    } else {
      refs.fileRegisterStorageNote.textContent = "File Register access is controlled by the administrator.";
    }
    renderFileRecords()
  } catch (e) {
    refs.fileRecordError.textContent = friendlyError(e)
  }
}

function renderFileRecords() {
  refs.fileRegisterCount && (refs.fileRegisterCount.textContent = String(state.fileRecords.length));
  const e = refs.fileRecordSearch.value.trim().toLowerCase(),
    t = refs.fileRecordStatusFilter.value,
    r = state.fileRecords.filter(r => (!t || r.status === t) && (!e || [r.fileNo, r.subject, r.category, r.section, r.status, r.remarks].join(" ").toLowerCase().includes(e)));
  refs.fileRecordSummary.textContent = `${r.length} file record${1===r.length?"":"s"}`, refs.fileRecordEmpty.hidden = r.length > 0, refs.fileRecordList.innerHTML = r.map(e => `<article class="file-record-card"><div class="file-number">${escapeHtml(e.fileNo)}</div><div class="file-record-main"><strong>${escapeHtml(e.subject)}</strong><p>${escapeHtml(e.remarks||"")}</p><small>${[e.category,e.section,e.status].filter(Boolean).map(escapeHtml).join(" · ")}</small></div><div class="file-record-actions">${e.fileLink?`<a href="${escapeAttribute(e.fileLink)}" target="_blank" rel="noopener">Open ↗</a>`:""}${"admin"===state.role?`<button data-edit-file-record="${escapeAttribute(e.id)}">Edit</button><button class="delete" data-delete-file-record="${escapeAttribute(e.id)}">Delete</button>`:""}</div></article>`).join("")
}
async function saveFileRecord(e) {
  e.preventDefault(), refs.fileRecordError.textContent = "";
  const t = {
    id: state.fileRecordEditId,
    fileNo: refs.fileRecordNo.value.trim(),
    subject: refs.fileRecordSubject.value.trim(),
    category: refs.fileRecordCategory.value.trim(),
    section: refs.fileRecordSection.value.trim(),
    status: refs.fileRecordStatus.value,
    remarks: refs.fileRecordRemarks.value.trim(),
    fileLink: refs.fileRecordLink.value.trim()
  };
  setButtonBusy(refs.saveFileRecordButton, !0, "Saving…");
  try {
    const e = await apiRequest("saveFileRecord", t);
    state.fileRecords = e.records || [], resetFileRecordForm(), renderFileRecords(), showToast("File record saved.")
  } catch (e) {
    refs.fileRecordError.textContent = friendlyError(e)
  } finally {
    setButtonBusy(refs.saveFileRecordButton, !1, "Save file record")
  }
}

function handleFileRecordAction(e) {
  const t = e.target.closest("[data-edit-file-record]"),
    r = e.target.closest("[data-delete-file-record]");
  t && editFileRecord(t.dataset.editFileRecord), r && deleteFileRecord(r.dataset.deleteFileRecord)
}

function editFileRecord(e) {
  const t = state.fileRecords.find(t => t.id === e);
  t && (state.fileRecordEditId = e, refs.fileRecordId.value = e, refs.fileRecordNo.value = t.fileNo, refs.fileRecordSubject.value = t.subject, refs.fileRecordCategory.value = t.category || "", refs.fileRecordSection.value = t.section || "", refs.fileRecordStatus.value = t.status || "Active", refs.fileRecordRemarks.value = t.remarks || "", refs.fileRecordLink.value = t.fileLink || "", refs.fileRecordFormHeading.textContent = "Edit file record", refs.cancelFileRecordEditButton.hidden = !1, refs.fileRecordNo.focus())
}
async function deleteFileRecord(e) {
  const t = state.fileRecords.find(t => t.id === e);
  if (t && confirm(`Delete File No. ${t.fileNo}?`)) try {
    const t = await apiRequest("deleteFileRecord", {
      id: e
    });
    state.fileRecords = t.records || [], renderFileRecords(), showToast("File record deleted.")
  } catch (e) {
    showToast(friendlyError(e), !0)
  }
}

function resetFileRecordForm() {
  state.fileRecordEditId = "", refs.fileRecordForm.reset(), refs.fileRecordStatus.value = "Active", refs.fileRecordFormHeading.textContent = "Add file record", refs.cancelFileRecordEditButton.hidden = !0, refs.fileRecordError.textContent = ""
}

function cssEscape(e) {
  return window.CSS && "function" == typeof window.CSS.escape ? window.CSS.escape(e) : String(e).replace(/["\\]/g, "\\$&")
}

function findEmployee(e) {
  return state.employees.find(t => t["Employee Code"] === e)
}
async function openStickyNotes() {
  refs.stickyNoteError.textContent = "", refs.stickyNotesDialog.open || refs.stickyNotesDialog.showModal();
  try {
    await loadStickyNotes()
  } catch (e) {
    refs.stickyNoteError.textContent = friendlyError(e)
  }
}
async function loadStickyNotes() {
  if (!state.token) return;
  const e = await apiRequest("getStickyNotes", {});
  state.stickyNotes = Array.isArray(e.notes) ? e.notes : [], renderStickyNotes()
}

function renderStickyNotes() {
  const e = state.stickyNotes.filter(e => "Completed" !== e.status),
    t = state.stickyNotes.filter(e => "Completed" === e.status);
  refs.stickyActiveCount.textContent = String(e.length), refs.stickyActiveSummary.textContent = `${e.length} active note${1===e.length?"":"s"}`, refs.stickyCompletedCount.textContent = String(t.length), refs.stickyActiveEmpty.hidden = e.length > 0, refs.stickyCompletedEmpty.hidden = t.length > 0, refs.stickySideCount.textContent = String(e.length), refs.stickyActiveList.innerHTML = e.map(e => stickyNoteMarkup(e, !1)).join(""), refs.stickyCompletedList.innerHTML = t.map(e => stickyNoteMarkup(e, !0)).join(""), renderStickyFocusNote()
}

function stickyNoteMarkup(e, t) {
  const r = ["yellow", "pink", "blue", "green", "purple", "orange"].includes(e.colour) ? e.colour : "yellow",
    s = e.dueDate ? `<span class="sticky-due">Due ${escapeHtml(formatDate(e.dueDate))}</span>` : '<span class="sticky-due no-date">No due date</span>',
    o = t ? `<small>Completed ${escapeHtml(e.completedAt||"")} ${e.completedBy?`by ${escapeHtml(e.completedBy)}`:""}</small>` : "",
    i = t ? "" : `<button class="sticky-mini-btn pin${state.stickyFocusId===e.id?" is-pinned":""}" type="button" data-pin-sticky-note="${escapeAttribute(e.id)}" aria-pressed="${state.stickyFocusId===e.id}">📌 ${state.stickyFocusId===e.id?"Pinned":"Keep open"}</button>`,
    n = "admin" === state.role ? `${t?"":`<button class="sticky-mini-btn edit" type="button" data-edit-sticky-note="${escapeAttribute(e.id)}">Edit</button><button class="sticky-complete-btn" type="button" data-complete-sticky-note="${escapeAttribute(e.id)}">✓ Completed</button>`}<button class="sticky-mini-btn delete" type="button" data-delete-sticky-note="${escapeAttribute(e.id)}">Delete</button>` : "",
    a = i || n ? `<div class="sticky-card-actions">${i}${n}</div>` : "";
  return `<article class="sticky-note-card ${r}${t?" is-completed":""}"><header><span>${escapeHtml(e.type||"Reminder")}</span>${s}</header><h4>${escapeHtml(e.title||"Untitled note")}</h4>${e.details?`<p>${escapeHtml(e.details)}</p>`:""}<footer>${o}${a}</footer></article>`
}
async function saveStickyNote(e) {
  e.preventDefault(), refs.stickyNoteError.textContent = "";
  const t = refs.stickyNoteForm.querySelector('input[name="stickyColour"]:checked'),
    r = {
      id: state.stickyEditId,
      type: refs.stickyNoteType.value,
      title: refs.stickyNoteTitle.value.trim(),
      details: refs.stickyNoteDetails.value.trim(),
      dueDate: refs.stickyNoteDueDate.value,
      colour: t ? t.value : "yellow"
    };
  if (!r.title) return refs.stickyNoteError.textContent = "Enter a title for the target or reminder.", void refs.stickyNoteTitle.focus();
  const s = Boolean(state.stickyEditId);
  setButtonBusy(refs.saveStickyNoteButton, !0, s ? "Updating…" : "Saving…");
  try {
    const e = await apiRequest("saveStickyNote", r);
    state.stickyNotes = Array.isArray(e.notes) ? e.notes : state.stickyNotes, cancelStickyEdit(), renderStickyNotes(), showToast(s ? "Target / reminder updated." : "Target / reminder saved.")
  } catch (e) {
    refs.stickyNoteError.textContent = friendlyError(e)
  } finally {
    setButtonBusy(refs.saveStickyNoteButton, !1, state.stickyEditId ? "Update note" : "Save note")
  }
}

function handleStickyNoteAction(e) {
  const t = e.target.closest("[data-pin-sticky-note]");
  if (t) return pinStickyFocus(t.dataset.pinStickyNote);
  const r = e.target.closest("[data-edit-sticky-note]");
  if (r) return editStickyNote(r.dataset.editStickyNote);
  const s = e.target.closest("[data-complete-sticky-note]");
  if (s) return completeStickyNote(s);
  const o = e.target.closest("[data-delete-sticky-note]");
  return o ? deleteStickyNote(o) : void 0
}

function readStickyFocusId() {
  try {
    return localStorage.getItem(STICKY_FOCUS_ID_STORAGE_KEY) || ""
  } catch {
    return ""
  }
}

function readStickyFocusCollapsed() {
  try {
    return "1" === localStorage.getItem(STICKY_FOCUS_COLLAPSED_STORAGE_KEY)
  } catch {
    return !1
  }
}

function readStickyFocusLayout() {
  try {
    const e = JSON.parse(localStorage.getItem(STICKY_FOCUS_LAYOUT_STORAGE_KEY) || "{}");
    return {
      size: Number.isInteger(e.size) ? Math.max(0, Math.min(STICKY_FOCUS_SIZES.length - 1, e.size)) : 1,
      x: Number.isFinite(e.x) ? e.x : null,
      y: Number.isFinite(e.y) ? e.y : null,
      width: Number.isFinite(e.width) ? e.width : null,
      height: Number.isFinite(e.height) ? e.height : null
    }
  } catch {
    return {
      size: 1,
      x: null,
      y: null,
      width: null,
      height: null
    }
  }
}

function saveStickyFocusPreference() {
  try {
    state.stickyFocusId ? localStorage.setItem(STICKY_FOCUS_ID_STORAGE_KEY, state.stickyFocusId) : localStorage.removeItem(STICKY_FOCUS_ID_STORAGE_KEY), localStorage.setItem(STICKY_FOCUS_COLLAPSED_STORAGE_KEY, state.stickyFocusCollapsed ? "1" : "0"), localStorage.setItem(STICKY_FOCUS_LAYOUT_STORAGE_KEY, JSON.stringify(state.stickyFocusLayout))
  } catch {}
}

function readStickySideTabLayout() {
  try {
    const e = JSON.parse(localStorage.getItem(STICKY_SIDE_TAB_LAYOUT_STORAGE_KEY) || "{}");
    return {
      x: Number.isFinite(e.x) ? e.x : null,
      y: Number.isFinite(e.y) ? e.y : null
    }
  } catch {
    return {
      x: null,
      y: null
    }
  }
}

function saveStickySideTabLayout() {
  try {
    localStorage.setItem(STICKY_SIDE_TAB_LAYOUT_STORAGE_KEY, JSON.stringify(state.stickySideTabLayout))
  } catch {}
}

function applyStickySideTabLayout() {
  if (!refs.stickySideTab || refs.stickySideTab.hidden) return;
  const e = Number.isFinite(state.stickySideTabLayout.x) && Number.isFinite(state.stickySideTabLayout.y);
  if (refs.stickySideTab.classList.toggle("is-dragged", e), !e) return refs.stickySideTab.style.removeProperty("left"), refs.stickySideTab.style.removeProperty("top"), refs.stickySideTab.style.removeProperty("right"), void refs.stickySideTab.style.removeProperty("bottom");
  const t = refs.stickySideTab.getBoundingClientRect(),
    r = Math.max(8, window.innerWidth - t.width - 8),
    s = Math.max(8, window.innerHeight - t.height - 8),
    o = Math.max(8, Math.min(r, state.stickySideTabLayout.x)),
    i = Math.max(8, Math.min(s, state.stickySideTabLayout.y));
  state.stickySideTabLayout.x = o, state.stickySideTabLayout.y = i, refs.stickySideTab.style.left = `${o}px`, refs.stickySideTab.style.top = `${i}px`, refs.stickySideTab.style.right = "auto", refs.stickySideTab.style.bottom = "auto"
}

function startStickySideTabDrag(e) {
  if ("mouse" === e.pointerType && 0 !== e.button) return;
  const t = refs.stickySideTab.getBoundingClientRect();
  state.stickySideTabDrag = {
    pointerId: e.pointerId,
    startX: e.clientX,
    startY: e.clientY,
    originX: t.left,
    originY: t.top,
    moved: !1
  }, state.stickySideTabLayout.x = t.left, state.stickySideTabLayout.y = t.top, refs.stickySideTab.classList.add("is-dragged");
  try {
    refs.stickySideTab.setPointerCapture(e.pointerId)
  } catch {}
  document.body.classList.add("sticky-focus-dragging"), e.preventDefault()
}

function moveStickySideTabDrag(e) {
  const t = state.stickySideTabDrag;
  if (!t || t.pointerId !== e.pointerId) return;
  const r = refs.stickySideTab.getBoundingClientRect(),
    s = Math.max(8, window.innerWidth - r.width - 8),
    o = Math.max(8, window.innerHeight - r.height - 8),
    i = Math.max(8, Math.min(s, t.originX + e.clientX - t.startX)),
    n = Math.max(8, Math.min(o, t.originY + e.clientY - t.startY));
  (Math.abs(e.clientX - t.startX) > 3 || Math.abs(e.clientY - t.startY) > 3) && (t.moved = !0), state.stickySideTabLayout.x = i, state.stickySideTabLayout.y = n, refs.stickySideTab.style.left = `${i}px`, refs.stickySideTab.style.top = `${n}px`, refs.stickySideTab.style.right = "auto", refs.stickySideTab.style.bottom = "auto", e.preventDefault()
}

function endStickySideTabDrag(e) {
  const t = state.stickySideTabDrag;
  if (t && t.pointerId === e.pointerId) {
    state.stickySideTabDrag = null, t.moved && (state.stickySideTabMoved = !0);
    try {
      refs.stickySideTab.releasePointerCapture(e.pointerId)
    } catch {}
    document.body.classList.remove("sticky-focus-dragging"), saveStickySideTabLayout()
  }
}

function handleStickySideTabClick(e) {
  if (state.stickySideTabMoved) return void(state.stickySideTabMoved = !1);
  openStickyNotes(e)
}

function pinStickyFocus(e) {
  const t = state.stickyNotes.find(t => t.id === e && "Completed" !== t.status);
  t && (state.stickyFocusId = e, state.stickyFocusCollapsed = !1, saveStickyFocusPreference(), renderStickyNotes(), showToast(`“${t.title||"Reminder"}” will remain open over the dashboard.`))
}

function unpinStickyFocus() {
  state.stickyFocusId = "", state.stickyFocusCollapsed = !1, saveStickyFocusPreference(), renderStickyNotes(), showToast("The sticky note was unpinned and collapsed to the side tab.")
}

function toggleStickyFocus() {
  if (state.stickyFocusToggleMoved) return void(state.stickyFocusToggleMoved = !1);
  state.stickyFocusId && (state.stickyFocusCollapsed = !state.stickyFocusCollapsed, saveStickyFocusPreference(), renderStickyFocusNote())
}

function changeStickyFocusSize(e) {
  const t = Math.max(0, Math.min(STICKY_FOCUS_SIZES.length - 1, state.stickyFocusLayout.size + e));
  t !== state.stickyFocusLayout.size && (state.stickyFocusLayout.size = t, state.stickyFocusLayout.width = STICKY_FOCUS_SIZES[t].width, state.stickyFocusLayout.height = STICKY_FOCUS_SIZES[t].height, saveStickyFocusPreference(), renderStickyFocusNote())
}

function resetStickyFocusLayout() {
  state.stickyFocusLayout = {
    size: 1,
    x: null,
    y: null,
    width: null,
    height: null
  }, saveStickyFocusPreference(), renderStickyFocusNote(), showToast("Sticky note returned to automatic fit and its original position.")
}

function startStickyFocusDrag(e) {
  if ("mouse" === e.pointerType && 0 !== e.button) return;
  const t = refs.stickyFocusNote.getBoundingClientRect();
  state.stickyFocusDrag = {
    pointerId: e.pointerId,
    startX: e.clientX,
    startY: e.clientY,
    originX: t.left,
    originY: t.top,
    el: e.currentTarget,
    moved: !1
  }, state.stickyFocusLayout.x = t.left, state.stickyFocusLayout.y = t.top;
  try {
    e.currentTarget.setPointerCapture(e.pointerId)
  } catch {}
  document.body.classList.add("sticky-focus-dragging"), e.preventDefault()
}

function startStickyFocusToggleDrag(e) {
  state.stickyFocusCollapsed && startStickyFocusDrag(e)
}

function moveStickyFocusDrag(e) {
  const t = state.stickyFocusDrag;
  if (!t || t.pointerId !== e.pointerId) return;
  const r = refs.stickyFocusNote.getBoundingClientRect(),
    s = Math.max(8, window.innerWidth - r.width - 8),
    o = Math.max(8, window.innerHeight - r.height - 8),
    i = Math.max(8, Math.min(s, t.originX + e.clientX - t.startX)),
    n = Math.max(8, Math.min(o, t.originY + e.clientY - t.startY));
  (Math.abs(e.clientX - t.startX) > 3 || Math.abs(e.clientY - t.startY) > 3) && (t.moved = !0), state.stickyFocusLayout.x = i, state.stickyFocusLayout.y = n, refs.stickyFocusNote.style.left = `${i}px`, refs.stickyFocusNote.style.top = `${n}px`, refs.stickyFocusNote.style.right = "auto", refs.stickyFocusNote.style.bottom = "auto", e.preventDefault()
}

function endStickyFocusDrag(e) {
  const t = state.stickyFocusDrag;
  if (t && t.pointerId === e.pointerId) {
    state.stickyFocusDrag = null, t.moved && t.el === refs.stickyFocusToggle && (state.stickyFocusToggleMoved = !0);
    try {
      (t.el || refs.stickyFocusDragHandle).releasePointerCapture(e.pointerId)
    } catch {}
    document.body.classList.remove("sticky-focus-dragging"), saveStickyFocusPreference()
  }
}

function startStickyFocusResize(e) {
  if ("mouse" === e.pointerType && 0 !== e.button) return;
  if (state.stickyFocusCollapsed) return;
  const t = refs.stickyFocusNote.getBoundingClientRect();
  state.stickyFocusResize = {
    pointerId: e.pointerId,
    startX: e.clientX,
    startY: e.clientY,
    startWidth: t.width,
    startHeight: t.height
  }, state.stickyFocusLayout.x = t.left, state.stickyFocusLayout.y = t.top;
  try {
    refs.stickyFocusResizeGrip.setPointerCapture(e.pointerId)
  } catch {}
  document.body.classList.add("sticky-focus-resizing"), e.preventDefault()
}

function moveStickyFocusResize(e) {
  const t = state.stickyFocusResize;
  if (!t || t.pointerId !== e.pointerId) return;
  const r = Math.max(240, window.innerWidth - (Number(state.stickyFocusLayout.x) || 8) - 8),
    s = Math.max(150, window.innerHeight - (Number(state.stickyFocusLayout.y) || 8) - 8),
    o = Math.max(240, Math.min(r, t.startWidth + e.clientX - t.startX)),
    i = Math.max(150, Math.min(s, t.startHeight + e.clientY - t.startY));
  state.stickyFocusLayout.width = o, state.stickyFocusLayout.height = i, refs.stickyFocusNote.style.width = `${o}px`, refs.stickyFocusNote.style.height = `${i}px`, e.preventDefault()
}

function endStickyFocusResize(e) {
  const t = state.stickyFocusResize;
  if (t && t.pointerId === e.pointerId) {
    state.stickyFocusResize = null;
    try {
      refs.stickyFocusResizeGrip.releasePointerCapture(e.pointerId)
    } catch {}
    document.body.classList.remove("sticky-focus-resizing"), saveStickyFocusPreference()
  }
}

function resizeStickyFocusWithKeyboard(e) {
  const t = {
    ArrowLeft: [-20, 0],
    ArrowRight: [20, 0],
    ArrowUp: [0, -20],
    ArrowDown: [0, 20]
  } [e.key];
  if (!t || state.stickyFocusCollapsed) return;
  const r = refs.stickyFocusNote.getBoundingClientRect();
  state.stickyFocusLayout.width = Math.max(240, r.width + t[0]), state.stickyFocusLayout.height = Math.max(150, r.height + t[1]), applyStickyFocusLayout(), saveStickyFocusPreference(), e.preventDefault()
}

function moveStickyFocusWithKeyboard(e) {
  const t = {
    ArrowLeft: [-20, 0],
    ArrowRight: [20, 0],
    ArrowUp: [0, -20],
    ArrowDown: [0, 20]
  } [e.key];
  if (!t) return;
  const r = refs.stickyFocusNote.getBoundingClientRect();
  state.stickyFocusLayout.x = (Number.isFinite(state.stickyFocusLayout.x) ? state.stickyFocusLayout.x : r.left) + t[0], state.stickyFocusLayout.y = (Number.isFinite(state.stickyFocusLayout.y) ? state.stickyFocusLayout.y : r.top) + t[1], applyStickyFocusLayout(), saveStickyFocusPreference(), e.preventDefault()
}

function applyStickyFocusLayout() {
  if (!refs.stickyFocusNote || refs.stickyFocusNote.hidden) return;
  const e = Math.max(0, Math.min(STICKY_FOCUS_SIZES.length - 1, state.stickyFocusLayout.size));
  state.stickyFocusLayout.size = e, refs.stickyFocusSizeLabel.textContent = STICKY_FOCUS_SIZES[e].label, refs.stickyFocusSizeDown.disabled = 0 === e, refs.stickyFocusSizeUp.disabled = e === STICKY_FOCUS_SIZES.length - 1;
  const t = Math.max(240, window.innerWidth - 16),
    r = Math.max(150, window.innerHeight - 16);
  if (!state.stickyFocusCollapsed && Number.isFinite(state.stickyFocusLayout.width) ? (state.stickyFocusLayout.width = Math.max(240, Math.min(t, state.stickyFocusLayout.width)), refs.stickyFocusNote.style.width = `${state.stickyFocusLayout.width}px`) : refs.stickyFocusNote.style.removeProperty("width"), !state.stickyFocusCollapsed && Number.isFinite(state.stickyFocusLayout.height) ? (state.stickyFocusLayout.height = Math.max(150, Math.min(r, state.stickyFocusLayout.height)), refs.stickyFocusNote.style.height = `${state.stickyFocusLayout.height}px`) : refs.stickyFocusNote.style.removeProperty("height"), !Number.isFinite(state.stickyFocusLayout.x) || !Number.isFinite(state.stickyFocusLayout.y)) return refs.stickyFocusNote.style.removeProperty("left"), refs.stickyFocusNote.style.removeProperty("top"), refs.stickyFocusNote.style.removeProperty("right"), void refs.stickyFocusNote.style.removeProperty("bottom");
  const s = refs.stickyFocusNote.getBoundingClientRect(),
    o = Math.max(8, window.innerWidth - s.width - 8),
    i = Math.max(8, window.innerHeight - s.height - 8),
    n = Math.max(8, Math.min(o, state.stickyFocusLayout.x)),
    a = Math.max(8, Math.min(i, state.stickyFocusLayout.y));
  state.stickyFocusLayout.x = n, state.stickyFocusLayout.y = a, refs.stickyFocusNote.style.left = `${n}px`, refs.stickyFocusNote.style.top = `${a}px`, refs.stickyFocusNote.style.right = "auto", refs.stickyFocusNote.style.bottom = "auto"
}

function renderStickyFocusNote() {
  const e = state.stickyNotes.find(e => e.id === state.stickyFocusId && "Completed" !== e.status);
  if (!e || refs.dashboardView.hidden) return state.stickyFocusId && !e && (state.stickyFocusId = "", state.stickyFocusCollapsed = !1, saveStickyFocusPreference()), refs.stickyFocusNote.hidden = !0, refs.stickySideTab.hidden = refs.dashboardView.hidden, void applyStickySideTabLayout();
  const t = ["yellow", "pink", "blue", "green", "purple", "orange"].includes(e.colour) ? e.colour : "yellow",
    r = Math.max(0, Math.min(STICKY_FOCUS_SIZES.length - 1, state.stickyFocusLayout.size));
  refs.stickyFocusNote.className = `sticky-focus-note ${t} ${STICKY_FOCUS_SIZES[r].className}${state.stickyFocusCollapsed?" is-collapsed":""}`, refs.stickyFocusType.textContent = e.type || "Reminder", refs.stickyFocusTitle.textContent = e.title || "Untitled note", refs.stickyFocusDetails.textContent = e.details || "No additional details.", refs.stickyFocusDue.textContent = e.dueDate ? `Due ${formatDate(e.dueDate)}` : "No due date", refs.stickyFocusEdit.dataset.stickyNoteId = e.id, refs.stickyFocusComplete.dataset.completeStickyNote = e.id, refs.stickyFocusToggle.setAttribute("aria-expanded", String(!state.stickyFocusCollapsed)), refs.stickyFocusChevron.textContent = state.stickyFocusCollapsed ? "+" : "−", refs.stickyFocusNote.hidden = !1, refs.stickySideTab.hidden = !0, applyStickyFocusLayout()
}

function editPinnedStickyNote() {
  const e = refs.stickyFocusEdit.dataset.stickyNoteId || state.stickyFocusId;
  e && openStickyNotes().then(() => editStickyNote(e)).catch(() => {})
}

function autoFitStickyDetailsInput() {
  const e = refs.stickyNoteDetails;
  e.style.height = "auto";
  const t = Math.max(88, Math.min(300, e.scrollHeight));
  e.style.height = `${t}px`, e.style.overflowY = e.scrollHeight > 300 ? "auto" : "hidden"
}

function editStickyNote(e) {
  const t = state.stickyNotes.find(t => t.id === e && "Completed" !== t.status);
  if (!t) return;
  state.stickyEditId = e, refs.stickyNoteType.value = t.type || "Reminder", refs.stickyNoteTitle.value = t.title || "", refs.stickyNoteDetails.value = t.details || "", autoFitStickyDetailsInput(), refs.stickyNoteDueDate.value = toIsoDate(t.dueDate || "");
  const r = refs.stickyNoteForm.querySelector(`input[name="stickyColour"][value="${CSS.escape(t.colour||"yellow")}"]`);
  r && (r.checked = !0), refs.saveStickyNoteButton.textContent = "Update note", refs.cancelStickyEditButton.hidden = !1, refs.stickyNoteError.textContent = "", refs.stickyNoteTitle.focus(), refs.stickyNoteForm.scrollIntoView({
    behavior: "smooth",
    block: "start"
  })
}

function cancelStickyEdit() {
  state.stickyEditId = "", refs.stickyNoteForm.reset(), refs.saveStickyNoteButton.textContent = "Save note", refs.cancelStickyEditButton.hidden = !0, refs.stickyNoteError.textContent = "", autoFitStickyDetailsInput()
}
async function completeStickyNote(e) {
  setButtonBusy(e, !0, "Moving…");
  try {
    const t = await apiRequest("completeStickyNote", {
      id: e.dataset.completeStickyNote
    });
    state.stickyNotes = Array.isArray(t.notes) ? t.notes : state.stickyNotes, renderStickyNotes(), showToast("Completed note was removed from active reminders and saved in the diary.")
  } catch (t) {
    showToast(friendlyError(t), !0), e.isConnected && setButtonBusy(e, !1, "✓ Completed")
  }
}
async function deleteStickyNote(e) {
  const t = e.dataset.deleteStickyNote,
    r = state.stickyNotes.find(e => e.id === t);
  if (r && window.confirm(`Delete “${r.title||"this note"}” permanently?`)) {
    setButtonBusy(e, !0, "Deleting…");
    try {
      const e = await apiRequest("deleteStickyNote", {
        id: t
      });
      state.stickyNotes = Array.isArray(e.notes) ? e.notes : state.stickyNotes, state.stickyEditId === t && cancelStickyEdit(), renderStickyNotes(), showToast("Target / reminder deleted.")
    } catch (t) {
      showToast(friendlyError(t), !0), e.isConnected && setButtonBusy(e, !1, "Delete")
    }
  }
}

/* Profile workspace 2.0. Read-only derived information; existing employee editor remains authoritative. */
function hrProfileDate_(value) {
  const iso = toIsoDate(value), date = iso ? parseDate(iso) : null;
  return date && toIsoLocal(date) === iso ? date : null;
}

function hrProfileMonths_(start, end) {
  if (!start || !end || start > end) return null;
  const months = (end.getFullYear() - start.getFullYear()) * 12 + end.getMonth() - start.getMonth();
  return Math.max(0, months - (end.getDate() < start.getDate() ? 1 : 0));
}

function hrProfileDuration_(months) {
  if (months == null) return "Not available";
  if (months === 0) return "Less than 1 month";
  const years = Math.floor(months / 12), remainder = months % 12;
  return [years ? years + " yr" : "", remainder ? remainder + " mo" : ""].filter(Boolean).join(" ");
}

function hrProfileSummary_(employee, pendingCount) {
  const today = hrProfileDate_(hrRetirementToday_()), joining = hrProfileDate_(employee["DoJ Govt"]),
    office = hrProfileDate_(employee["DoJ in Current Office"] || employee["DoJ in ADG"]),
    retirement = hrProfileDate_(employee.DoR), relieving = hrProfileDate_(employee["Relieving Date"]),
    present = isPresentStrengthStatus(strengthStatus(employee)),
    retired = ["Retired", "Retired Oth Off"].includes(strengthStatus(employee)),
    end = present ? today : retired ? (relieving || retirement) : null;
  const elapsed = end && end <= today ? hrProfileDuration_(hrProfileMonths_(joining, end)) : "Not available";
  const tenureEnd = present ? today : relieving && relieving <= today ? relieving : retired && retirement && retirement <= today ? retirement : null;
  const tenure = hrProfileDuration_(hrProfileMonths_(office, tenureEnd));
  const days = retirement && today ? Math.round((Date.UTC(retirement.getFullYear(),retirement.getMonth(),retirement.getDate()) - Date.UTC(today.getFullYear(),today.getMonth(),today.getDate())) / 86400000) : null;
  const countdown = !present ? "Not applicable" : days === null ? "Not recorded" : days < 0 ? "Date passed — verify" : days === 0 ? "Today" : days + " days";
  return [
    ["Elapsed since Govt joining", elapsed, "Calendar duration; not qualifying service", ""],
    ["Current-office tenure", tenure, office && today && office > today ? "Recorded joining date is in the future: "+formatDate(toIsoLocal(office)) : "From recorded office joining date", office && today && office > today ? "attention" : ""],
    ["Recorded retirement", countdown, retirement ? formatDate(toIsoLocal(retirement)) : "No valid retirement date", present && days !== null && days <= 365 ? "attention" : ""],
    ["Pending work", pendingCount == null ? "Not configured" : String(pendingCount), "Non-empty recorded work lines", ""]
  ];
}

function hrProfileSection_(key, title, fields, employee, extra = "") {
  return '<section class="detail-section hr-profile-section" data-hr-profile-section="' + escapeAttribute(key) + '"><h3>' + escapeHtml(title) + '</h3>' + (fields.length ? '<dl>' + fields.map(field => detailRow(field, field==="Strength Status"?strengthStatus(employee):employee[field])).join("") + '</dl>' : "") + extra + '</section>';
}

function openEmployeeDetails(e) {
  if (!e || !state.token || refs.dashboardView.hidden) return;
  state.detailEmployeeCode = e["Employee Code"] || "";
  const t = e["Employee Name"] || "Employee details", r = e.Designation || "Designation not recorded",
    s = e["Employee Code"] || "No employee code", o = strengthStatus(e), i = sensitivityStatus(e);
  refs.detailsAvatar.textContent = initials(t);
  refs.detailsEmployeeName.textContent = t;
  refs.detailsEmployeeSubtitle.textContent = r + " · " + s;
  refs.detailsStrengthStatus.className = "badge strength " + strengthClass(o);
  refs.detailsStrengthStatus.textContent = o;
  refs.detailsStrengthStatus.title=hrAutoRetired_(e)?"Automatic retirement display based on recorded DoR; saved status: "+hrRecordedStrength_(e):"";
  refs.detailsPostSensitivity.className = "badge sensitivity " + sensitivityClass(i);
  refs.detailsPostSensitivity.textContent = "Post: " + i;

  const historyKey = completedWorkHistoryColumnKey(), pendingKey = pendingWorkColumnKey();
  const fields = state.columns.filter((field, index, list) => field !== historyKey && list.indexOf(field) === index);
  const groups = DETAIL_SECTIONS.map((section, index) => ({key: ["identity","service","personal","admin"][index],title:section.title,fields:section.fields.filter(field => fields.includes(field))})).filter(section => section.fields.length);
  const assigned = new Set(groups.flatMap(section => section.fields));
  const custom = fields.filter(field => !assigned.has(field) && field !== pendingKey);
  const pending = pendingKey ? pendingWorkItems(e[pendingKey]) : null;
  if (pendingKey || historyKey) groups.push({key:"work",title:"Pending & completed work",fields:pendingKey ? [pendingKey] : [],extra:historyKey ? completedWorkHistoryDetailsMarkup(e[historyKey]) : ""});
  if (custom.length) groups.push({key:"custom",title:"Additional information",fields:custom});
  const milestones = [
    ["Government joining",e["DoJ Govt"]],
    ["Current office joining",e["DoJ in Current Office"] || e["DoJ in ADG"]],
    ["Relieving / exit",e["Relieving Date"]],
    ["Recorded retirement",e.DoR]
  ].map(([label,value]) => [label,hrProfileDate_(value)]).filter(item => item[1]).sort((a,b) => a[1]-b[1]);
  const milestoneMarkup = '<section class="hr-profile-milestones" data-hr-profile-section="service"><h3>Recorded service milestones</h3>' +
    (milestones.length ? '<ol>' + milestones.map(([label,date])=>'<li><span>'+escapeHtml(label)+'</span><strong>'+escapeHtml(formatDate(toIsoLocal(date)))+'</strong></li>').join("")+'</ol>' : '<p class="detail-empty">No valid service milestone dates recorded.</p>') +
    '<p>Based only on recorded dates; not a verified service book or posting history.</p></section>';
  const tabs = [{key:"all",title:"All details"}].concat(groups.map(({key,title})=>({key,title:key==="identity"?"Identity":key==="service"?"Service":key==="personal"?"Personal & contact":key==="admin"?"Administration":key==="work"?"Work history":title})));
  const summary = hrProfileSummary_(e, pending === null ? null : pending.length);
  refs.employeeDetailsContent.innerHTML =
    (hrAutoRetired_(e)?'<p class="hr-retirement-note">Automatic retirement status · Recorded DoR has passed. Original status and relieving date remain unchanged in the employee record.</p>':"") +
    '<div class="hr-profile-summary" aria-label="Service snapshot">' + summary.map(([label,value,note,tone])=>'<div class="hr-profile-metric '+tone+'"><span>'+escapeHtml(label)+'</span><strong>'+escapeHtml(value)+'</strong><small>'+escapeHtml(note)+'</small></div>').join("") + '</div>' +
    '<nav class="hr-profile-tabs" aria-label="Employee profile sections">' + tabs.map(({key,title})=>'<button type="button" data-hr-profile-tab="'+escapeAttribute(key)+'" aria-pressed="'+String(key==="all")+'">'+escapeHtml(title)+'</button>').join("") + '</nav>' +
    groups.map(group=>hrProfileSection_(group.key,group.title,group.fields,e,group.extra)).join("") + milestoneMarkup;
  refs.employeeDetailsContent.querySelectorAll("[data-hr-profile-tab]").forEach(button=>button.addEventListener("click",()=>{
    const selected = button.dataset.hrProfileTab;
    refs.employeeDetailsContent.querySelectorAll("[data-hr-profile-tab]").forEach(tab=>tab.setAttribute("aria-pressed",String(tab===button)));
    refs.employeeDetailsContent.querySelectorAll("[data-hr-profile-section]").forEach(section=>section.hidden=selected!=="all" && section.dataset.hrProfileSection!==selected);
  }));
  refs.employeeDetailsContent.scrollTop = 0;
  refs.detailsEditButton.hidden = "admin" !== state.role;
  const printButton=document.getElementById("hrPrintServiceProfile");if(printButton)printButton.disabled=!String(e["Employee Code"]||"").trim()||!state.attentionEmployeeLoadedAt;
  if (!refs.employeeDetailsDialog.open) refs.employeeDetailsDialog.showModal();
}

function completedWorkHistoryDetailsMarkup(e) {
  const t = completedWorkHistoryItems(e),
    r = t.length ? `<ol>${t.map(e=>`<li>${escapeHtml(e)}</li>`).join("")}</ol>` : '<p class="detail-empty">No completed work has been archived.</p>';
  return `<details class="completed-work-profile"><summary><span>Completed work history</span><b>${t.length} hidden item${1===t.length?"":"s"}</b></summary><div>${r}</div></details>`
}

function detailRow(e, t) {
  let r = null == t ? "" : String(t).trim();
  "Strength Status" === e && (r = r || "Not set"), "Post Sensitivity" === e && (r = r || "Not set");
  let s = r ? escapeHtml(r) : '<span class="detail-empty">Not recorded</span>';
  ["DoB", "DoR", "DoJ Govt", "DoJ in Current Office", "Relieving Date"].includes(e) && r && (s = escapeHtml(formatDate(r))), "Strength Status" === e && (s = `<span class="badge strength ${strengthClass(r)}">${escapeHtml(r)}</span>`), "Post Sensitivity" === e && (s = `<span class="badge sensitivity ${sensitivityClass(r)}">${escapeHtml(r)}</span>`), "Email" === e && r && (s = `<a href="mailto:${escapeAttribute(r)}">${escapeHtml(r)}</a>`), "Mob" === e && r && (s = `<a href="tel:${escapeAttribute(r)}">${escapeHtml(r)}</a>`);
  const o = "REMARK ADMN" === e ? "detail-value remarks" : "detail-value",
    i = ["detail-row"];
  ["REMARK ADMN", "Present/Permanent Address"].includes(e) && i.push("detail-wide");
  const n = columnVisualClass(e);
  return n && i.push(n), r && "employee-name-column" === n && (s = `<span class="employee-name-deep-blue">${s}</span>`), r && isPendingWorkColumn(e) && (s = `<span class="pending-work-red-text">${s}</span>`), `<div class="${i.join(" ")}" data-field="${escapeAttribute(e)}"><dt>${escapeHtml(detailLabel(e))}</dt><dd class="${o}">${s}</dd></div>`
}

function detailLabel(e) {
  return columnLabel(e) || e
}

function editSelectedEmployee() {
  const e = findEmployee(state.detailEmployeeCode);
  e && "admin" === state.role && (refs.employeeDetailsDialog.close(), openEmployeeDialog(e))
}

function openEmployeeDialog(e) {
  const t = e || {};
  refs.employeeForm.reset(), refs.employeeFormError.textContent = "", refs.employeeDialogTitle.textContent = e ? "Edit employee" : "Add employee", refs.fieldDoJOfficeLabel.textContent = columnLabel("DoJ in Current Office") || "DoJ in ADG", refs.originalEmployeeCode.value = t["Employee Code"] || "", refs.fieldEmployeeName.value = t["Employee Name"] || "", refs.fieldEmployeeCode.value = t["Employee Code"] || "", refs.fieldDesignation.value = t.Designation || "", setSelectValue(refs.fieldGroup, t.Grp || ""), refs.fieldRemarks.value = t["REMARK ADMN"] || "", refs.fieldDoB.value = toIsoDate(t.DoB || ""), refs.fieldDoR.value = toIsoDate(t.DoR || ""), setSelectValue(refs.fieldCategory, t.Cat || ""), refs.fieldDoJGovt.value = toIsoDate(t["DoJ Govt"] || ""), refs.fieldDoJOffice.value = toIsoDate(t["DoJ in Current Office"] || t["DoJ in ADG"] || ""), refs.fieldAddress.value = t["Present/Permanent Address"] || t["Present/Permanent"] || "", setSelectValue(refs.fieldPostSensitivity, t["Post Sensitivity"] || ""), setSelectValue(refs.fieldStrengthStatus, t["Strength Status"] || (e ? "" : "Present")), refs.fieldRelievingDate.value = toIsoDate(t["Relieving Date"] || ""), refs.fieldMobile.value = t.Mob || "", refs.fieldEmail.value = t.Email || "", refs.fieldAge.value = t.AGE || "", renderCustomEmployeeFields(t), renderPendingWorkArchiveTools(), updateStrengthDateState(), refs.employeeDialog.showModal(), setTimeout(() => refs.fieldEmployeeName.focus(), 30)
}

function renderCustomEmployeeFields(e) {
  const t = state.customColumns.filter(e => !isCompletedWorkHistoryColumn(e.key)),
    r = t.map(t => {
      const r = e[t.key] || "";
      return isPendingWorkColumn(t.key) ? `<label class="span-two pending-work-edit-field"><span>${escapeHtml(columnLabel(t.key))}</span><textarea rows="3" maxlength="500" data-custom-employee-field="${escapeAttribute(t.key)}" placeholder="Enter one pending work item per line">${escapeHtml(r)}</textarea><small>Keep each work item on a separate line so completed items can be moved individually.</small></label>` : `<label><span>${escapeHtml(columnLabel(t.key))}</span><input type="text" maxlength="500" data-custom-employee-field="${escapeAttribute(t.key)}" value="${escapeAttribute(r)}"></label>`
    }).join(""),
    s = completedWorkHistoryColumnKey(),
    o = s ? `<input type="hidden" maxlength="500" data-custom-employee-field="${escapeAttribute(s)}" value="${escapeAttribute(e[s]||"")}">` : "";
  refs.customEmployeeFields.innerHTML = r + o, refs.customEmployeeFields.closest(".custom-fields-section").hidden = 0 === t.length
}

function pendingWorkItems(e) {
  return String(e || "").split(/\r?\n/).map(e => e.trim()).filter(Boolean)
}

function completedWorkHistoryItems(e) {
  return String(e || "").split(/\r?\n/).map(e => e.trim()).filter(Boolean)
}

function customEmployeeField(e) {
  return e ? refs.customEmployeeFields.querySelector(`[data-custom-employee-field="${cssEscape(e)}"]`) : null
}

function handleCustomEmployeeFieldInput(e) {
  const t = e.target.closest("[data-custom-employee-field]");
  t && isPendingWorkColumn(t.dataset.customEmployeeField) && renderPendingWorkArchiveTools(!0)
}

function renderPendingWorkArchiveTools(e) {
  const t = pendingWorkColumnKey(),
    r = customEmployeeField(t),
    s = e && refs.pendingWorkArchiveSection.open,
    o = Boolean(t && r);
  if (refs.pendingWorkArchiveButton.disabled = !o, refs.pendingWorkArchiveButton.textContent = o ? "Move finished pending work" : "Pending Work column needed", refs.pendingWorkArchiveToolbarNote.textContent = o ? "Select finished items and move them into the dated completed history." : "Use Manage columns once to add a column named Pending Work or Pending Works.", refs.pendingWorkArchiveSection.hidden = !t || !r, !t || !r) return;
  refs.pendingWorkArchiveSection.open = Boolean(s);
  const i = pendingWorkItems(r.value);
  refs.pendingWorkArchiveSummary.textContent = i.length ? `${i.length} pending work item${1===i.length?"":"s"}` : "No pending work", refs.pendingWorkArchiveNote.textContent = i.length ? "Select finished items below. They will leave Pending Works and move into the dated hidden history when you save the employee." : "Enter pending work above, keeping one item on each line.", refs.pendingWorkItemList.innerHTML = i.length ? i.map((e, t) => `\n    <label class="pending-work-check-row">\n      <input type="checkbox" data-pending-work-index="${t}">\n      <span>${escapeHtml(e)}</span>\n    </label>\n  `).join("") : '<p class="pending-work-archive-empty">No unfinished work is recorded.</p>', renderCompletedWorkHistoryEditor(), updateMoveCompletedWorkButton(), refs.pendingWorkArchiveButton.textContent = i.length ? `Move finished work · ${i.length}` : "Move finished pending work"
}

function openPendingWorkArchive() {
  refs.pendingWorkArchiveButton.disabled || refs.pendingWorkArchiveSection.hidden || (refs.pendingWorkArchiveSection.open = !0, requestAnimationFrame(() => {
    refs.pendingWorkArchiveSection.scrollIntoView({
      behavior: "smooth",
      block: "nearest"
    });
    const e = refs.pendingWorkItemList.querySelector("[data-pending-work-index]");
    e && e.focus({
      preventScroll: !0
    })
  }))
}

function renderCompletedWorkHistoryEditor() {
  const e = customEmployeeField(completedWorkHistoryColumnKey()),
    t = completedWorkHistoryItems(e ? e.value : "");
  refs.completedWorkHistoryCount.textContent = `${t.length} hidden item${1===t.length?"":"s"}`, refs.completedWorkHistoryList.innerHTML = t.length ? `<ol>${t.map(e=>`<li>${escapeHtml(e)}</li>`).join("")}</ol>` : '<p class="pending-work-archive-empty">No completed work has been archived.</p>'
}

function updateMoveCompletedWorkButton() {
  const e = refs.pendingWorkItemList.querySelectorAll("[data-pending-work-index]:checked").length;
  refs.moveCompletedWorkButton.disabled = 0 === e, refs.moveCompletedWorkButton.textContent = e ? `✓ Move ${e} selected to completed` : "✓ Move selected to completed"
}
async function ensureCompletedWorkHistoryColumn() {
  let e = completedWorkHistoryColumnKey();
  if (e) return e;
  const t = await apiRequest("addCustomColumn", {
    label: "Completed Work History"
  });
  if (applyColumnMetadata(t), e = String(t.key || completedWorkHistoryColumnKey()), !e) throw new Error("Completed Work History could not be created.");
  return refs.customEmployeeFields.insertAdjacentHTML("beforeend", `<input type="hidden" maxlength="500" data-custom-employee-field="${escapeAttribute(e)}" value="">`), state.dashboardColumns = state.dashboardColumns.filter(e => state.columns.includes(e)), saveDashboardColumnPreference(), updateChooseColumnsButton(), e
}
async function moveSelectedWorkToCompleted() {
  const e = customEmployeeField(pendingWorkColumnKey()),
    t = new Set([...refs.pendingWorkItemList.querySelectorAll("[data-pending-work-index]:checked")].map(e => Number(e.dataset.pendingWorkIndex)));
  if (e && t.size) {
    setButtonBusy(refs.moveCompletedWorkButton, !0, "Moving…"), refs.employeeFormError.textContent = "";
    try {
      const r = customEmployeeField(await ensureCompletedWorkHistoryColumn()),
        s = pendingWorkItems(e.value),
        o = s.filter((e, r) => t.has(r)),
        i = s.filter((e, r) => !t.has(r)),
        n = formatDate(isoToday()),
        a = o.map(e => `Completed on ${n} — ${e}`),
        l = completedWorkHistoryItems(r ? r.value : ""),
        d = a.concat(l).join("\n");
      if (d.length > 500) throw new Error("Legacy history is full. No work was removed. Use the permanent Pending Work Centre archive after the backend is upgraded.");
      e.value = i.join("\n"), r.value = d, renderPendingWorkArchiveTools(!0), refs.completedWorkHistoryDetails.open = !1, showToast(`${o.length} work item${1===o.length?"":"s"} moved to completed history. Choose Save employee to keep the change.`)
    } catch (e) {
      refs.employeeFormError.textContent = friendlyError(e)
    } finally {
      setButtonBusy(refs.moveCompletedWorkButton, !1, "✓ Move selected to completed"), updateMoveCompletedWorkButton()
    }
  }
}

function setSelectValue(e, t) {
  t && ![...e.options].some(e => e.value === t) && e.add(new Option(t, t)), e.value = t
}

function updateCalculatedFields() {
  refs.fieldAge.value = calculateAge(refs.fieldDoB.value), refs.fieldDoR.value || (refs.fieldDoR.value = calculateGovernmentRetirement(refs.fieldDoB.value))
}

function updateStrengthDateState() {
  const e = refs.fieldStrengthStatus.value,
    t = Boolean(e && !isPresentStrengthStatus(e));
  refs.fieldRelievingDate.disabled = !t, refs.fieldRelievingDate.required = t, t || (refs.fieldRelievingDate.value = ""), refs.relievingDateHint.textContent = t ? "Required for relieved, transferred or retired staff, including Other Office statuses" : "Not required for Present or Present Oth Off"
}
async function saveEmployee(e) {
  e.preventDefault();
  if (state.role !== "admin" || !state.token || refs.dashboardView.hidden || refs.saveEmployeeButton.disabled) return;
  if (refs.employeeFormError.textContent = "", !refs.employeeForm.reportValidity()) return;
  const t = {
    "Employee Name": refs.fieldEmployeeName.value.trim(),
    "Employee Code": refs.fieldEmployeeCode.value.trim(),
    Designation: refs.fieldDesignation.value.trim(),
    Grp: refs.fieldGroup.value,
    "REMARK ADMN": refs.fieldRemarks.value.trim(),
    DoB: refs.fieldDoB.value,
    DoR: refs.fieldDoR.value,
    Cat: refs.fieldCategory.value,
    "DoJ Govt": refs.fieldDoJGovt.value,
    "DoJ in Current Office": refs.fieldDoJOffice.value,
    "Present/Permanent Address": refs.fieldAddress.value.trim(),
    Mob: refs.fieldMobile.value.trim(),
    Email: refs.fieldEmail.value.trim(),
    AGE: refs.fieldAge.value,
    "Post Sensitivity": refs.fieldPostSensitivity.value,
    "Strength Status": refs.fieldStrengthStatus.value,
    "Relieving Date": refs.fieldRelievingDate.value
  };
  refs.customEmployeeFields.querySelectorAll("[data-custom-employee-field]").forEach(e => {
    t[e.dataset.customEmployeeField] = e.value.trim()
  }), setButtonBusy(refs.saveEmployeeButton, !0, "Saving…");
  try {
    await apiRequest("saveEmployee", {
      employee: t,
      originalEmployeeCode: refs.originalEmployeeCode.value
    }), refs.employeeDialog.close(), showToast(refs.originalEmployeeCode.value ? "Employee record updated." : "Employee added."), await loadEmployees()
  } catch (e) {
    refs.employeeFormError.textContent = friendlyError(e)
  } finally {
    setButtonBusy(refs.saveEmployeeButton, !1, "Save employee")
  }
}
async function deleteEmployee(e) {
  if (confirm(`Delete the record of ${e["Employee Name"]}?\n\nThis action will be recorded in the activity log.`)) {
    showLoading("Deleting employee record…");
    try {
      await apiRequest("deleteEmployee", {
        employeeCode: e["Employee Code"]
      }), showToast("Employee record deleted."), await loadEmployees()
    } catch (e) {
      showToast(friendlyError(e), !0)
    } finally {
      hideLoading()
    }
  }
}
async function importCsv(e) {
  const t = e.target.files[0];
  if (e.target.value = "", t) try {
    const e = parseCsv(await t.text());
    if (!e.length) throw new Error("The CSV file contains no employee rows.");
    if (e.length > 1e3) throw new Error("Import a maximum of 1,000 employees at a time.");
    if (!confirm(`Import ${e.length} employee record(s)? Existing employee codes will be updated.`)) return;
    showLoading(`Importing ${e.length} employee records…`);
    const r = await apiRequest("importEmployees", {
      employees: e
    });
    showToast(`Import complete: ${r.created} added, ${r.updated} updated${r.skipped?`, ${r.skipped} skipped`:""}.`), await loadEmployees()
  } catch (e) {
    showToast(friendlyError(e), !0)
  } finally {
    hideLoading()
  }
}
async function replaceAllCsv(e) {
  const t = e.target.files[0];
  if (e.target.value = "", t) try {
    const e = parseCsv(await t.text());
    if (!e.length) throw new Error("The CSV file contains no employee rows.");
    if (e.length > 1e3) throw new Error("Import a maximum of 1,000 employees at a time.");
    const r = findDuplicateEmployeeCode(e);
    if (r) throw new Error(`Employee code appears more than once: ${r}`);
    if (!confirm(`Replace ALL dashboard employee data with ${e.length} record(s)?\n\nThe current employee list will be backed up automatically in Google Drive before it is deleted.`)) return;
    if ("REPLACE" !== prompt("Final confirmation: type REPLACE to continue.")) return void showToast("Replace-all cancelled. No data was changed.");
    showLoading(`Backing up current data and replacing it with ${e.length} records…`);
    const s = await apiRequest("replaceEmployees", {
      employees: e
    });
    showToast(`Replacement complete: ${s.replaced} employee record(s) loaded; ${s.previous} previous record(s) backed up.`), await loadEmployees(!0), s.backupFileUrl && confirm(`Automatic backup created: ${s.backupFileName}. Open it in Google Drive?`) && window.open(s.backupFileUrl, "_blank", "noopener")
  } catch (e) {
    showToast(friendlyError(e), !0)
  } finally {
    hideLoading()
  }
}

function parseCsv(e) {
  const t = [];
  let r = [],
    s = "",
    o = !1;
  e = String(e || "").replace(/^\uFEFF/, "");
  for (let i = 0; i < e.length; i += 1) {
    const n = e[i];
    o ? '"' === n && '"' === e[i + 1] ? (s += '"', i += 1) : '"' === n ? o = !1 : s += n : '"' === n ? o = !0 : "," === n ? (r.push(s), s = "") : "\n" === n ? (r.push(s.replace(/\r$/, "")), t.push(r), r = [], s = "") : s += n
  }
  if ((s || r.length) && (r.push(s.replace(/\r$/, "")), t.push(r)), !t.length) return [];
  const i = t.findIndex(e => {
    const t = e.map(e => e.trim());
    return t.includes("Employee Name") && t.includes("Employee Code")
  });
  if (i < 0) throw new Error("CSV columns missing: Employee Name and Employee Code.");
  const n = new Map;
  state.columns.forEach(e => {
    [e, columnLabel(e), DEFAULT_COLUMN_LABELS[e]].filter(Boolean).forEach(t => n.set(String(t).trim().toLocaleLowerCase(), e))
  }), Object.entries(CSV_HEADER_ALIASES).forEach(([e, t]) => n.set(e.toLocaleLowerCase(), t));
  const a = t[i].map(e => {
    const t = e.trim();
    return n.get(t.toLocaleLowerCase()) || CSV_HEADER_ALIASES[t] || t
  });
  return ["Employee Name", "Employee Code"].forEach(e => {
    if (!a.includes(e)) throw new Error(`CSV column missing: ${e}`)
  }), t.slice(i + 1).map(e => {
    const t = {};
    return a.forEach((r, s) => {
      state.columns.includes(r) && (t[r] = null == e[s] ? "" : e[s].trim())
    }), t
  }).filter(e => state.columns.some(t => !["Sl No.", "AGE"].includes(t) && String(e[t] || "").trim()))
}

function findDuplicateEmployeeCode(e) {
  const t = new Set;
  for (const r of e) {
    const e = String(r["Employee Code"] || "").trim().toLowerCase();
    if (e) {
      if (t.has(e)) return r["Employee Code"];
      t.add(e)
    }
  }
  return ""
}

function exportFilteredCsv() {
  if(!state.token||refs.dashboardView.hidden||!state.attentionEmployeeLoadedAt||state.inlineEditCode||state.headerLabelsDirty)return showToast("Load saved records and finish edits before exporting.",true);
  const columns=visibleTableColumns();
  const e = [columns.map(columnLabel)].concat(state.filtered.map((e,i) => columns.map(t => t==="Sl No."?i+1:t==="Strength Status"?strengthStatus(e):e[t]??""))).map(e => e.map(hrAdminCsvSafe_).join(",")).join("\r\n");
  downloadBlob(new Blob(["\ufeff" + e], {
    type: "text/csv;charset=utf-8"
  }), `ADG_HR_Employees_${isoToday()}.csv`), showToast(`Exported ${state.filtered.length} employee record(s).`)
}
async function createBackup(legacy) {
  if (state.role !== "admin" || !state.token || refs.dashboardView.hidden || refs.backupButton.disabled) return;
  if(legacy!==true&&hrBackupCentreAvailable_()){hrBackupCentreOpen_();return;}
  const token = state.token;
  refs.backupButton.disabled = true;
  showLoading("Creating a Drive backup…");
  try {
    const e = await apiRequest("createBackup", {});
    if (token !== state.token) return;
    state.hrBackupAcknowledgedAt = Date.now();
    showToast("Backup creation acknowledged by server.");
    if (hrTrustedBackupUrl_(e.fileUrl) && confirm("Backup created successfully. Open it in Google Drive?")) window.open(e.fileUrl, "_blank", "noopener,noreferrer");
  } catch (e) {
    showToast(friendlyError(e), !0)
  } finally {
    refs.backupButton.disabled = false;
    hideLoading()
  }
}
async function openAdministrationSettings() {
  if(state.role!=="admin"||!state.token||refs.dashboardView.hidden)return;
  if(isMobileSidebarWidth())closeMobileSidebar();
  refs.securitySettingsError.textContent="";
  if(!refs.administrationDialog.open)refs.administrationDialog.showModal();
  hrAdminSection_("modules");
  await hrAdminLoad_();
}
async function saveSecuritySettings(event) {
  event.preventDefault();
  if(state.role!=="admin"||!state.token||!refs.administrationDialog.open||!hrAdminReady_.security||hrAdminBusy_)return;
  const minutes=normalizeSessionTimeoutMinutes(refs.sessionTimeoutMinutes.value,0);
  if(!minutes){refs.securitySettingsError.textContent="Choose an available inactivity period.";return;}
  await hrAdminSave_("security","saveSecuritySettings",{sessionTimeoutMinutes:minutes},response=>{
    if(!SESSION_ALLOWED_TIMEOUT_MINUTES.includes(Number(response?.sessionTimeoutMinutes)))throw Error("The server did not confirm the saved timeout.");
    applySessionTimeoutResponse(response);
    const now=Date.now();state.sessionLastActivityWrite=now;state.sessionLastHeartbeat=now;sessionStorage.setItem(SESSION_LAST_ACTIVITY_KEY,String(now));clearSessionWarning();armSessionIdleTimer();
    showToast("Automatic sign-out set to "+formatSessionTimeoutLabel(state.sessionTimeoutMinutes)+".");
  });
}
async function changePassword(e) {
  if (e.preventDefault(), refs.passwordFormError.textContent = "", refs.newPassword.value === refs.confirmPassword.value) try {
    await apiRequest("changePassword", {
      currentPassword: refs.currentPassword.value,
      newPassword: refs.newPassword.value
    }), refs.passwordDialog.close(), refs.passwordForm.reset(), showToast("Password changed. Please sign in again."), clearSession(), showLogin()
  } catch (e) {
    refs.passwordFormError.textContent = friendlyError(e)
  } else refs.passwordFormError.textContent = "New passwords do not match."
}

function apiRequest(e, t, r = !0) {
  const requestToken = r ? state.token : "";
  const alertTicket = hrAlertTicket_(e, requestToken);
  return new Promise((s, o) => {
    if (!isApiConfigured()) return void o(Object.assign(new Error("Google Apps Script URL is not configured."), {
      code: "NOT_CONFIGURED"
    }));
    const i = hrSecureRequestId_(),
      n = document.createElement("iframe");
    n.name = `hr_api_${i}`, n.title = "HR API response", n.style.display = "none";
    const a = document.createElement("form");
    a.method = "POST", a.action = CONFIG.API_URL, a.target = n.name, a.style.display = "none";
    const l = document.createElement("input");
    l.type = "hidden", l.name = "payload", l.value = JSON.stringify({
      action: e,
      data: t || {},
      token: requestToken,
      requestId: i,
      origin: location.origin
    }), a.appendChild(l);
    let d = !1;
    const c = () => {
        window.removeEventListener("message", m), a.remove(), setTimeout(() => n.remove(), 0)
      },
      u = setTimeout(() => {
        d || (d = !0, c(), o(Object.assign(new Error(r && requestToken !== state.token ? "Session changed; request discarded." : "The backend took too long to respond."), {
          code: r && requestToken !== state.token ? "SESSION_CHANGED" : "TIMEOUT"
        })))
      }, CONFIG.REQUEST_TIMEOUT_MS),
      m = e => {
        if (e.data && e.data.channel === CONFIG.CHANNEL && e.data.requestId === i && !d && hrTrustedApiMessage_(e, n.contentWindow))
          if (d = !0, clearTimeout(u), c(), r && requestToken !== state.token) {
            o(Object.assign(new Error("Session changed; response discarded."), {code:"SESSION_CHANGED"}));
          } else if (e.data.ok) {
            const payload = e.data.data || {};
            try { hrAlertAccept_(alertTicket, payload); } catch (_) { /* Alerts must never interrupt existing API operations. */ }
            s(payload);
          }
          else {
            const t = Object.assign(new Error(e.data.message || "Request failed."), {
              code: e.data.code || "API_ERROR"
            });
            r && "SESSION_EXPIRED" === t.code && state.token && requestToken === state.token && window.setTimeout(() => {
              if (requestToken !== state.token) return;
              clearSession(), state.employees = [], state.filtered = [], state.stickyNotes = [], state.namedFilterViews = [], showLogin(), refs.loginError.textContent = "Your session expired. Please sign in again."
            }, 0), o(t)
          }
      };
    try {
      window.addEventListener("message", m);
      document.body.append(n, a);
      a.submit();
    } catch (error) {
      if (!d) {
        d = true;
        clearTimeout(u);
        c();
        o(Object.assign(new Error("Unable to send the request. Check the connection and refresh before retrying."), {code:"REQUEST_SEND_FAILED"}));
      }
    }
  })
}

function isApiConfigured() {
  return /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(CONFIG.API_URL)
}

function showLoading(e) {
  refs.loadingText.textContent = e || "Loading…", refs.loadingOverlay.hidden = !1
}

function hideLoading() {
  refs.loadingOverlay.hidden = !0
}

function showToast(e, t) {
  const r = document.createElement("div");
  r.className = "toast" + (t ? " error" : ""), r.textContent = e, refs.toastRegion.appendChild(r), setTimeout(() => r.remove(), 4500)
}

function setButtonBusy(e, t, r) {
  e.disabled = t;
  (e.querySelector("span") || e).textContent = r
}

function friendlyError(e) {
  return {
    INVALID_LOGIN: "Incorrect username or password.",
    LOGIN_BLOCKED: "Too many failed attempts. Please wait 10 minutes.",
    SESSION_EXPIRED: "Your session expired. Please sign in again.",
    FORBIDDEN: "Your account does not have permission for this action.",
    DUPLICATE_CODE: "That employee code already exists.",
    DUPLICATE_IMPORT_CODE: "The CSV contains a duplicate employee code.",
    INVALID_IMPORT_ROW: e.message,
    INVALID_SENSITIVITY: "Select Sensitive or Non-Sensitive for Post Sensitivity.",
    INVALID_COLUMN_NAME: "Enter a clear name for the new column.",
    INVALID_STICKY_NOTE: "Enter a title for the target or reminder.",
    INVALID_SESSION_TIMEOUT: "Choose 5, 10, 15, 20 or 30 minutes.",
    STICKY_NOTE_NOT_FOUND: "That target or reminder is no longer available. Refresh and try again.",
    INVALID_FILTER_VIEW: "Enter a short name for this saved filter view.",
    FILTER_VIEW_LIMIT: "A maximum of 30 saved filter views can be stored. Delete one before adding another.",
    FILTER_VIEW_NOT_FOUND: "That saved filter view is no longer available. Refresh and try again.",
    DUPLICATE_COLUMN_LABEL: "Every column name must be different.",
    CUSTOM_COLUMN_LIMIT: "A maximum of 12 custom columns can be added.",
    PROTECTED_COLUMN: "The 18 essential HR columns are protected and cannot be deleted.",
    ORIGIN_BLOCKED: "This GitHub address is not allowed by the backend.",
    NOT_SETUP: "The backend is not linked to the employee spreadsheet. Run setupHRDashboard() once in Apps Script.",
    SHEET_UNAVAILABLE: "The backend cannot open the Employees sheet. Check the spreadsheet and the Apps Script account permission.",
    INVALID_RESPONSE: "The backend replied without employee data. Confirm that the current Apps Script deployment contains the getEmployees action.",
    SERVER_ERROR: "The backend encountered an error while reading the employee sheet. Check the latest Apps Script execution log.",
    UNKNOWN_ACTION: `Backend update incomplete. Deploy Code.gs v${CONFIG.REQUIRED_BACKEND_VERSION} as a new version, sign in again, and retry.`,
    SHEET_SCHEMA_MISMATCH: "The Sheet columns cannot be safely matched. Use Replace all data with the corrected CSV.",
    TIMEOUT: "The backend did not respond. Check the Apps Script deployment and internet connection.",
    NOT_CONFIGURED: "Connect the Apps Script web app URL in app.js first."
  } [e.code] || e.message || "Something went wrong. Please try again."
}

function versionAtLeast(e, t) {
  const r = e => String(e || "").split(".").map(e => Number(e) || 0),
    s = r(e),
    o = r(t);
  for (let e = 0; e < Math.max(s.length, o.length); e += 1) {
    if ((s[e] || 0) > (o[e] || 0)) return !0;
    if ((s[e] || 0) < (o[e] || 0)) return !1
  }
  return Boolean(e)
}

function calculateAge(e) {
  const t = ageOnDate(e, new Date);
  return null == t ? "" : String(t)
}

function calculateGovernmentRetirement(e) {
  const t = parseDate(e);
  if (!t) return "";
  const r = t.getFullYear() + 60,
    s = t.getMonth();
  return toIsoLocal(1 === t.getDate() ? new Date(r, s, 0) : new Date(r, s + 1, 0))
}

function hrRecordedStrength_(employee) {
  return String(employee && employee["Strength Status"] || "").trim() || "Not set";
}
function hrRetirementToday_() {
  const minute=Math.floor(Date.now()/60000);
  if(hrRetirementToday_.minute===minute&&hrRetirementToday_.value)return hrRetirementToday_.value;
  const formatter=hrRetirementToday_.formatter||(hrRetirementToday_.formatter=new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}));
  const parts=formatter.formatToParts(new Date());
  const get=type=>parts.find(p=>p.type===type).value;
  hrRetirementToday_.minute=minute;return hrRetirementToday_.value=get("year")+"-"+get("month")+"-"+get("day");
}
function strengthStatus(employee,referenceDate) {
  const recorded=hrRecordedStrength_(employee);
  if(!isPresentStrengthStatus(recorded))return recorded;
  const retirement=hrProfileDate_(employee.DoR);
  const today=referenceDate instanceof Date?toIsoLocal(referenceDate):referenceDate||hrRetirementToday_();
  if(retirement&&toIsoLocal(retirement)<today)return recorded==="Present Oth Off"?"Retired Oth Off":"Retired";
  return recorded;
}
function hrAutoRetired_(employee){return hrRecordedStrength_(employee)!==strengthStatus(employee);}

function isPresentStrengthStatus(e) {
  return ["Present", "Present Oth Off"].includes(String(e || "").trim())
}

function strengthClass(e) {
  return String(e || "").toLowerCase().replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "") || "not-set"
}

function sensitivityStatus(e) {
  return String(e && e["Post Sensitivity"] || "").trim() || "Not set"
}

function sensitivityClass(e) {
  return String(e || "").toLowerCase().replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "") || "not-set"
}

function initials(e) {
  return String(e || "E").trim().split(/\s+/).slice(0, 2).map(e => e.charAt(0)).join("").toUpperCase() || "E"
}

function parseDate(e) {
  if (!e) return null;
  const t = toIsoDate(e);
  if (!t) return null;
  const r = t.split("-").map(Number),
    s = new Date(r[0], r[1] - 1, r[2]);
  return Number.isNaN(s.getTime()) ? null : s
}

function toIsoDate(e) {
  const t = String(e || "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return t;
  const r = t.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})$/);
  return r ? `${r[3]}-${r[2].padStart(2,"0")}-${r[1].padStart(2,"0")}` : ""
}

function toIsoLocal(e) {
  return `${e.getFullYear()}-${String(e.getMonth()+1).padStart(2,"0")}-${String(e.getDate()).padStart(2,"0")}`
}

function formatDate(e) {
  const t = parseDate(e);
  return t ? new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  }).format(t) : e
}

function isoToday() {
  return toIsoLocal(new Date)
}

function csvEscape(e) {
  const t = String(null == e ? "" : e);
  return /[",\r\n]/.test(t) ? `"${t.replace(/"/g,'""')}"` : t
}

function downloadBlob(e, t) {
  const r = URL.createObjectURL(e),
    s = document.createElement("a");
  s.href = r, s.download = t, document.body.appendChild(s), s.click(), s.remove(), setTimeout(() => URL.revokeObjectURL(r), 1e3)
}

function highlight(e, t) {
  const r = escapeHtml(e);
  if (!t) return r;
  const s = t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return r.replace(new RegExp(`(${s})`, "ig"), "<mark>$1</mark>")
}

function escapeHtml(e) {
  return String(null == e ? "" : e).replace(/[&<>"']/g, e => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  } [e]))
}

function escapeAttribute(e) {
  return escapeHtml(e).replace(/`/g, "&#096;")
}

function debounce(e, t) {
  let r;
  return (...s) => {
    clearTimeout(r), r = setTimeout(() => e(...s), t)
  }
}

function handleKeyboardShortcut(e) {
  if(!(e.metaKey||e.ctrlKey)||e.altKey||e.key.toLowerCase()!=="k"||!state.token||refs.dashboardView.hidden)return;
  const current=document.querySelector("dialog[open]");
  if(current&&current.id!=="hrGlobalSearchDialog")return;
  e.preventDefault();
  if(e.shiftKey){if(current)current.close();refs.globalSearch.focus();return;}
  hrGlobalSearchOpen_();
}
document.addEventListener("DOMContentLoaded", init);
/* Administrative Attention Centre: existing data only, no new write actions or scheduled calls. */
let hrAttentionGeneration_ = 0;
let hrAttentionRows_ = [];
let hrAttentionCategory_ = "all";
function hrAttentionReset_() {
  hrAttentionGeneration_++;
  hrAttentionRows_ = [];
  hrAttentionCategory_ = "all";
  state.attentionEmployeeLoadedAt = 0;
  const dialog = document.getElementById("hrAttentionDialog");
  if (dialog) {
    if (dialog.open) dialog.close();
    dialog.querySelector("[data-attention-results]").textContent = "";
    dialog.querySelector("[data-attention-cards]").textContent = "";
    dialog.querySelector("[data-attention-status]").textContent = "";
  }
}
function hrAttentionDays_(value, today) {
  const date = hrProfileDate_(value);
  if (!date || !today) return null;
  return Math.round((Date.UTC(date.getFullYear(),date.getMonth(),date.getDate()) - Date.UTC(today.getFullYear(),today.getMonth(),today.getDate()))/86400000);
}
function hrAttentionBuild_(employees, notes, diary, pendingKey, today) {
  const rows=[];
  const add=(category,title,detail,days,source,code="",due="",priority="U")=>rows.push({category,title:String(title||"Untitled"),detail:String(detail||""),days,source,code,due,priority});
  for(const employee of employees) {
    const name=employee["Employee Name"]||"Employee name not recorded", code=String(employee["Employee Code"]||"");
    const status=strengthStatus(employee,today), present=isPresentStrengthStatus(status);
    if(isPresentStrengthStatus(hrRecordedStrength_(employee))&&!present)add("verify",name,"Retirement date passed; shown as "+status+". Confirm the saved status and actual relieving date when appropriate.",null,"employee",code,toIsoDate(employee.DoR));
    if(present) {
      const days=hrAttentionDays_(employee.DoR,today);
      if(days!==null && days<=365) add(days<0?"verify":"retirement",name,days<0?"Recorded retirement date passed; verify strength status":employee.Designation||"Retirement planning",days,"employee",code,toIsoDate(employee.DoR));
      const missing=[];
      for(const field of ["Employee Name","Employee Code","Designation","Grp","DoB","DoR","DoJ Govt","DoJ in Current Office","Post Sensitivity"]) {
        const value=field==="DoJ in Current Office"?(employee[field]||employee["DoJ in ADG"]):employee[field];
        if(["DoB","DoR","DoJ Govt","DoJ in Current Office"].includes(field)?!hrProfileDate_(value):!String(value||"").trim()||(field==="Post Sensitivity"&&!SENSITIVITY_VALUES.includes(String(value).trim()))) missing.push(detailLabel(field));
      }
      if(missing.length) add("verify",name,"Check: "+missing.join(", "),null,"employee",code);
    } else if(status==="Not set") add("verify",name,"Strength status not recorded",null,"employee",code);
    if(pendingKey) {
      for (const line of pendingWorkItems(employee[pendingKey])) {
        const item=hrWorkParse_(line), labels=hrWorkLabels_(item);
        const days=hrAttentionDays_(item.due,today);
        add("pending",name,item.subject+" · "+labels.status+" · "+labels.priority+" priority",days,"employee",code,item.due,item.priority);
      }
    }
  }
  for(const note of notes) {
    if(String(note.status||"").toLowerCase()==="completed") continue;
    const days=hrAttentionDays_(note.dueDate,today);
    add("reminder",note.title,note.type||"Active reminder",days,"reminder","",days===null?"":toIsoDate(note.dueDate));
  }
  for(const entry of diary) {
    if(!hrDiaryMatchesCategory_(entry,"Follow-up")) continue;
    const due=hrDiaryDueFromTags_(entry.tags),days=hrAttentionDays_(due,today);
    add("followup",entry.title,"Still marked for follow-up; review completion",days,"diary","",days===null?"":due);
  }
  return rows.sort((a,b)=>(a.days===null?Infinity:a.days)-(b.days===null?Infinity:b.days)||a.title.localeCompare(b.title));
}
function hrAttentionRender_() {
  const dialog=document.getElementById("hrAttentionDialog");
  if(!dialog||!dialog.open||!state.token||refs.dashboardView.hidden)return;
  const cats=[["all","All items"],["retirement","Retirements ≤ 1 year"],["pending","Open work items"],["reminder","Active reminders"],["followup","Marked follow-ups"],["verify","Record checks"]];
  const filters=[["overdue","Past due / review"],["today","Due today"],["next7","Due within 7 days"],["next30","Due within 30 days"],["high","High-priority work"]];
  const cards=filters.concat(cats.slice(1)).map(([key,label])=>[key,label,hrAttentionRows_.filter(row=>hrAlertMatches_(row,key)).length]);
  dialog.querySelector("[data-attention-cards]").innerHTML=cards.map(([key,label,count])=>'<button type="button" data-attention-filter="'+key+'" aria-pressed="'+(hrAttentionCategory_===key)+'"><span>'+escapeHtml(label)+'</span><strong>'+count+'</strong></button>').join("");
  const select=dialog.querySelector("[data-attention-select]");select.value=hrAttentionCategory_;
  const filtered=hrAttentionRows_.map((row,index)=>({row,index})).filter(({row})=>hrAlertMatches_(row,hrAttentionCategory_));
  const search=dialog.querySelector("[data-attention-search]").value.trim().toLowerCase();
  const matching=filtered.filter(({row})=>!search||[row.title,row.detail,row.category,row.due].join(" ").toLowerCase().includes(search));
  const results=dialog.querySelector("[data-attention-results]");
  results.innerHTML=matching.length?matching.map(({row,index})=>{
    const due=row.days===null?"No date / not applicable":row.days<0?Math.abs(row.days)+" days past date":row.days===0?"Today":row.days+" days remaining";
    const tone=row.days!==null&&row.days<0?"past":row.days!==null&&row.days<=30?"soon":"";
    const label=cats.find(([key])=>key===row.category)?.[1]||row.category;
    return '<article class="hr-attention-row"><div><small>'+escapeHtml(label)+'</small><strong>'+escapeHtml(row.title)+'</strong><p>'+escapeHtml(row.detail)+'</p></div><div class="hr-attention-due '+tone+'">'+(row.due?escapeHtml(formatDate(row.due))+' · ':"")+escapeHtml(due)+'</div><button type="button" data-attention-open="'+index+'">'+(row.source==="employee"?"Profile":row.source==="diary"?"Open diary":"Open reminders")+'</button></article>';
  }).join(""):'<p class="hr-attention-empty">No matching items in the available sources. Check source status above.</p>';
  dialog.querySelector("[data-attention-count]").textContent=matching.length+" matching items · categories may overlap";
}
async function hrAttentionLoad_() {
  const dialog=document.getElementById("hrAttentionDialog");
  if(!dialog||!state.token||refs.dashboardView.hidden)return;
  const token=state.token,generation=++hrAttentionGeneration_;
  const status=dialog.querySelector("[data-attention-status]"),refresh=dialog.querySelector("[data-attention-refresh]");
  refresh.disabled=true;status.textContent="Loading reminders and diary follow-ups. Employee information uses the latest loaded directory.";
  hrAttentionRows_=[];hrAttentionRender_();
  const [notes,diary]=await Promise.allSettled([apiRequest("getStickyNotes",{}),apiRequest("getDiaryEntries",{})]);
  if(token!==state.token||generation!==hrAttentionGeneration_||!dialog.open||refs.dashboardView.hidden)return;
  try{
  const notesOk=notes.status==="fulfilled"&&Array.isArray(notes.value?.notes);
  const diaryOk=diary.status==="fulfilled"&&Array.isArray(diary.value?.entries);
  const employeesOk=Boolean(state.attentionEmployeeLoadedAt)&&Array.isArray(state.employees);
  const pendingKey=employeesOk?pendingWorkColumnKey():"";
  hrAttentionRows_=hrAttentionBuild_(employeesOk?state.employees:[],notesOk?notes.value.notes:[],diaryOk?diary.value.entries:[],pendingKey,hrProfileDate_(hrRetirementToday_()));
  status.textContent=[employeesOk?"Employee directory: loaded "+new Date(state.attentionEmployeeLoadedAt).toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"}):"Employee directory: not loaded; use dashboard Refresh",notesOk?"Reminders: loaded":"Reminders: unavailable",diaryOk?"Diary: loaded":"Diary: unavailable",pendingKey?"Pending work: configured":"Pending work: unavailable / not configured"].join(" • ");
  hrAttentionRender_();
  }catch(error){status.textContent="Attention records could not be prepared: "+friendlyError(error);hrAttentionRows_=[];hrAttentionRender_();}
  finally{if(generation===hrAttentionGeneration_)refresh.disabled=false;}
}
function hrAttentionInit_() {
  const dialog=document.getElementById("hrAttentionDialog"),launch=document.getElementById("hrAttentionButton");
  if(!dialog||!launch)return;
  launch.addEventListener("click",()=>hrAttentionOpen_("all"));
  dialog.addEventListener("close",()=>{
    hrAttentionGeneration_++;hrAttentionRows_=[];
    dialog.querySelector("[data-attention-results]").textContent="";
    dialog.querySelector("[data-attention-cards]").textContent="";
    dialog.querySelector("[data-attention-status]").textContent="";
  });
  dialog.querySelector("[data-attention-refresh]").addEventListener("click",hrAttentionLoad_);
  dialog.querySelector("[data-attention-search]").addEventListener("input",hrAttentionRender_);
  dialog.querySelector("[data-attention-select]").addEventListener("change",event=>{hrAttentionCategory_=event.target.value;hrAttentionRender_()});
  dialog.addEventListener("click",event=>{
    const filter=event.target.closest("[data-attention-filter]");
    if(filter){hrAttentionCategory_=filter.dataset.attentionFilter;hrAttentionRender_();return;}
    const button=event.target.closest("[data-attention-open]");
    if(!button||!state.token||refs.dashboardView.hidden)return;
    const row=hrAttentionRows_[Number(button.dataset.attentionOpen)];if(!row)return;
    if(row.source==="employee"){
      const employee=state.employees.find(item=>String(item["Employee Code"]||"")===row.code&&row.code);
      if(!employee){showToast("Employee code missing or record changed. Check the directory.",true);return;}
      dialog.close();openEmployeeDetails(employee);
    }else{dialog.close();if(row.source==="diary")openWorkDiary();else openStickyNotes();}
  });
}
document.addEventListener("DOMContentLoaded",hrAttentionInit_);

/* Service register workspace: read-only master data and unsaved strength planning inputs. */
let hrRegisterRows_=[];
let hrRegisterHeaders_=[];
let hrRegisterSanction_=new Map();
let hrRegisterMode_="retirement";
function hrRegisterReset_(){
  hrPostingReset_();
  hrCustomReset_();
  hrReviewReset_();
  hrSanctionReset_();
  hrRegisterRows_=[];hrRegisterHeaders_=[];hrRegisterSanction_.clear();hrRegisterMode_="retirement";
  const d=document.getElementById("hrServiceDialog");
  if(d){if(d.open)d.close();d.querySelector("[data-service-results]").textContent="";d.querySelector("[data-service-summary]").textContent="";d.querySelector("[data-service-status]").textContent="";d.querySelector("[data-service-search]").value="";d.querySelector("[data-service-fields]").textContent="";}
}
function hrRegisterBuild_(mode,employees,today,fields=[],horizon=365){
  const rows=[];
  const present=employees.filter(e=>isPresentStrengthStatus(strengthStatus(e,today)));
  const identity=e=>[String(e["Employee Name"]||"Not recorded"),String(e["Employee Code"]||""),String(e.Designation||"Not recorded"),strengthStatus(e,today)];
  const row=(e,cells)=>({cells,code:String(e["Employee Code"]||"")});
  if(mode==="strength"){
    const groups=new Map();
    for(const e of employees){
      const group=String(e.Grp||"Not recorded").trim()||"Not recorded",designation=String(e.Designation||"Not recorded").trim()||"Not recorded";
      const key=hrSanctionKey_(group,designation);
      if(!groups.has(key))groups.set(key,{group,designation,local:0,other:0,exited:0,unknown:0});
      const g=groups.get(key),status=strengthStatus(e,today);
      if(status==="Present")g.local++;
      else if(status==="Present Oth Off")g.other++;
      else if(["Relieved","Transferred","Retired","Relieved Oth Off","Transferred Oth Off","Retired Oth Off"].includes(status))g.exited++;
      else g.unknown++;
    }
    const enabled=hrSanctionEnabled_(),keyFor=(g,d)=>hrSanctionKey_(g,d);
    if(enabled)for(const record of hrSanctionRecords_.values()){
      const existing=Array.from(groups.values()).some(g=>keyFor(g.group,g.designation)===keyFor(record.group,record.designation));
      if(!existing)groups.set(keyFor(record.group,record.designation),{group:record.group,designation:record.designation,local:0,other:0,exited:0,unknown:0});
    }
    for(const [key,g] of groups){
      const record=enabled?hrSanctionRecords_.get(keyFor(g.group,g.designation)):null;
      const sanctioned=record?.sanctioned;
      rows.push({key,local:g.local,cells:[g.group,g.designation,String(g.local),String(g.other),String(g.exited),String(g.unknown),...(enabled?[sanctioned==null?"":String(sanctioned),sanctioned==null?"Not assessed":String(sanctioned-g.local),record?.reference||"",record?.effective||""]:[])]});
    }
    return {headers:["Group","Designation","Present (local)","Present (other office)","Exited","Status unclear",...(enabled?["Sanctioned local posts","Difference (sanctioned − local)","Order reference","Effective date"]:[])],rows:rows.sort((a,b)=>a.cells[0].localeCompare(b.cells[0])||a.cells[1].localeCompare(b.cells[1]))};
  }
  if(mode==="retirement"){
    for(const e of present){
      const days=hrAttentionDays_(e.DoR,today);
      if(days!==null&&days>horizon)continue;
      rows.push({...row(e,[...identity(e),hrProfileDate_(e.DoR)?formatDate(e.DoR):"Not recorded / invalid",days===null?"Verify date":days<0?"Date passed — verify":days===0?"Today":days+" days"]),days:days===null?Infinity:days});
    }
    rows.sort((a,b)=>a.days-b.days||a.cells[0].localeCompare(b.cells[0]));
    return {headers:["Employee","Code","Designation","Strength status","Recorded retirement","Time remaining"],rows};
  }
  if(mode==="sensitive"){
    for(const e of present){
      const office=e["DoJ in Current Office"]||e["DoJ in ADG"],date=hrProfileDate_(office),months=hrProfileMonths_(date,today);
      rows.push({...row(e,[...identity(e),sensitivityStatus(e),date?formatDate(office):"Not recorded / invalid",hrProfileDuration_(months)]),months:months===null?-1:months});
    }
    rows.sort((a,b)=>b.months-a.months||a.cells[0].localeCompare(b.cells[0]));
    return {headers:["Employee","Code","Designation","Strength status","Post classification","Office joining","Office tenure (not post tenure)"],rows};
  }
  if(mode==="macp"||mode==="apar"){
    for(const e of present){
      const joining=hrProfileDate_(e["DoJ Govt"]),months=hrProfileMonths_(joining,today);
      const values=fields.map(field=>String(e[field]??"").trim()||"Not recorded");
      rows.push(row(e,[...identity(e),...(mode==="macp"?[joining?formatDate(e["DoJ Govt"]):"Not recorded / invalid",hrProfileDuration_(months)]:[]),...values]));
    }
    rows.sort((a,b)=>a.cells[0].localeCompare(b.cells[0]));
    return {headers:["Employee","Code","Designation","Strength status",...(mode==="macp"?["Government joining","Elapsed calendar service"]:[]),...fields.map(columnLabel)],rows};
  }
  for(const e of employees){
    const joining=e["DoJ in Current Office"]||e["DoJ in ADG"];
    const leaving=e["Relieving Date"];
    rows.push(row(e,[...identity(e),hrProfileDate_(joining)?formatDate(joining):"Not recorded / invalid",hrProfileDate_(leaving)?formatDate(leaving):"Not recorded"]));
  }
  rows.sort((a,b)=>a.cells[0].localeCompare(b.cells[0]));
  return {headers:["Employee","Code","Designation","Strength status","Current office joining","Recorded relieving"],rows};
}
function hrRegisterRender_(){
  const d=document.getElementById("hrServiceDialog");
  if(!d||!d.open||!state.token||refs.dashboardView.hidden)return;
  if(["macp","apar"].includes(hrRegisterMode_)&&!hrReviewEnabled_(hrRegisterMode_))hrRegisterMode_="retirement";
  if(hrRegisterMode_==="posting-history"&&!hrPostingEnabled_())hrRegisterMode_="movement";
  const mode=hrRegisterMode_,loaded=Boolean(state.attentionEmployeeLoadedAt);
  d.querySelector("[data-posting-tools]").hidden=mode!=="posting-history";
  if(mode!=="posting-history"){d.querySelector("[data-posting-form]").hidden=true;d.querySelector("[data-posting-history]").textContent="";}
  if(mode==="posting-history"){hrPostingRender_(d);return;}
  const reviewMode=["macp","apar"].includes(mode);
  d.querySelector("[data-review-tools]").hidden=!reviewMode;
  if(!reviewMode)d.querySelector("[data-review-form]").hidden=true;
  if(reviewMode){hrReviewRender_(d,mode);return;}
  const status=d.querySelector("[data-service-status]"),fieldsBox=d.querySelector("[data-service-fields]"),horizonBox=d.querySelector("[data-service-horizon-wrap]");
  horizonBox.hidden=mode!=="retirement";
  fieldsBox.hidden=!["macp","apar"].includes(mode);
  const fields=Array.from(fieldsBox.querySelectorAll("input:checked")).map(input=>input.value).filter(field=>state.columns.includes(field));
  const notes={
    retirement:"Present employees only (including other offices). Passed or missing dates are retained for verification.",
    strength:hrSanctionEnabled_()?"Present (local) excludes Present Oth Off. Saved sanctioned posts are local approved figures. Difference is arithmetic, not a certified vacancy position. "+(hrSanctionLoaded_?"Register loaded.":"Register not loaded; refresh before use."):"Working strength only. Optional sanctioned-strength module is disabled or not available.",
    sensitive:"Current-office tenure is not sensitive-post tenure. No rotation date or rule-based eligibility is assumed.",
    macp:"Select existing MACP-related columns below. Elapsed calendar service is not qualifying service. No eligibility or due date is inferred.",
    apar:"Select existing APAR-related columns below. No missing APAR or submission deadline is inferred without recorded reporting-year and status information.",
    movement:"Current recorded joining and relieving dates only; this is not a complete transfer or posting history."
  };
  status.textContent=(loaded?"Directory loaded "+new Date(state.attentionEmployeeLoadedAt).toLocaleString("en-IN"):"Employee records not loaded. Close and use dashboard Refresh.")+" • "+notes[mode];
  if(["macp","apar"].includes(mode)&&!fields.length)status.textContent+=" No source columns selected; this is a workforce reference list, not a completed register.";
  const result=hrRegisterBuild_(mode,loaded?state.employees:[],hrProfileDate_(hrRetirementToday_()),fields,Number(d.querySelector("[data-service-horizon]").value));
  const search=d.querySelector("[data-service-search]").value.trim().toLowerCase();
  d.querySelector("[data-sanction-tools]").hidden=mode!=="strength"||!hrSanctionEnabled_();
  d.querySelector("[data-service-clear-sanction]").hidden=true;
  if(mode!=="strength"||!hrSanctionEnabled_())d.querySelector("[data-sanction-form]").hidden=true;
  hrRegisterHeaders_=result.headers;hrRegisterRows_=result.rows.filter(row=>!search||row.cells.join(" ").toLowerCase().includes(search));
  d.querySelector("[data-service-summary]").textContent=loaded?hrRegisterRows_.length+" matching "+(mode==="strength"?"designation/group rows":"employee records"):"Data unavailable";
  const target=d.querySelector("[data-service-results]");
  target.innerHTML=hrRegisterRows_.length?'<table><thead><tr><th>Sl No.</th>'+result.headers.map(label=>'<th>'+escapeHtml(label)+'</th>').join("")+(mode==="strength"?(hrSanctionEnabled_()?"<th>Action</th>":""):"<th>Action</th>")+'</tr></thead><tbody>'+hrRegisterRows_.map((row,i)=>'<tr><td>'+(i+1)+'</td>'+row.cells.map(value=>'<td>'+escapeHtml(value||"—")+'</td>').join("")+(mode==="strength"?(hrSanctionEnabled_()?'<td><button type="button" data-sanction-edit="'+i+'"'+(!hrSanctionLoaded_?" disabled":"")+'>Set posts</button></td>':""):'<td><button type="button" data-service-open="'+i+'"'+(row.code?"":" disabled")+'>Profile</button></td>')+'</tr>').join("")+'</tbody></table>':'<p class="hr-service-empty">No matching records in the loaded directory.</p>';
  const exportBlocked=!loaded||!hrRegisterRows_.length||(mode==="strength"&&hrSanctionEnabled_()&&!hrSanctionLoaded_);
  d.querySelector("[data-service-export]").disabled=exportBlocked;
  const xlsx=d.querySelector("[data-service-xlsx]");if(xlsx)xlsx.disabled=exportBlocked;
  d.querySelectorAll("[data-service-mode]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.serviceMode===mode)));
}
function hrRegisterFields_(){
  const d=document.getElementById("hrServiceDialog"),box=d.querySelector("[data-service-fields]");
  box.textContent="";
  if(!["macp","apar"].includes(hrRegisterMode_)||hrReviewEnabled_(hrRegisterMode_))return;
  const fields=state.columns.filter(field=>!CORE_COLUMNS.includes(field)&&!isCompletedWorkHistoryColumn(field)&&!isPendingWorkColumn(field));
  const legend=document.createElement("p");legend.textContent="Choose relevant existing custom columns. If none exist, use Manage columns to create and populate appropriate source fields.";box.append(legend);
  for(const field of fields){
    const label=document.createElement("label"),input=document.createElement("input");
    input.type="checkbox";input.value=field;
    input.checked=new RegExp(hrRegisterMode_==="macp"?"\\bMACP\\b":"\\bAPAR\\b","i").test(columnLabel(field));
    label.append(input,document.createTextNode(columnLabel(field)));box.append(label);
  }
}
function hrRegisterCsv_(){
  const d=document.getElementById("hrServiceDialog");
  if(!state.token||refs.dashboardView.hidden||!d.open||!hrRegisterRows_.length||d.querySelector("[data-service-export]").disabled)return;
  if(hrRegisterMode_==="posting-history"&&(!hrPostingEnabled_()||!hrPostingLoaded_||hrPostingBusy_))return;
  const safe=value=>{const s=String(value??"");return csvEscape(/^[\s]*[=+@\-\t\r]/.test(s)&&!/^-\d+$/.test(s)?"'"+s:s)};
  const rows=[["Service register — "+hrRegisterMode_],["Reference date",hrRetirementToday_()],["Basis",d.querySelector("[data-service-status]").textContent],["Sl No.",...hrRegisterHeaders_],...hrRegisterRows_.map((row,i)=>[i+1,...row.cells])];
  downloadBlob(new Blob(["\ufeff"+rows.map(row=>row.map(safe).join(",")).join("\r\n")],{type:"text/csv;charset=utf-8"}),"HR-"+hrRegisterMode_+"-"+isoToday()+".csv");
}
function hrRegisterInit_(){
  const d=document.getElementById("hrServiceDialog"),launch=document.getElementById("hrServiceButton");
  if(!d||!launch)return;
  launch.addEventListener("click",()=>{
    if(!state.token||refs.dashboardView.hidden)return;
    if(isMobileSidebarWidth())closeMobileSidebar();
    hrRegisterMode_="retirement";d.querySelector("[data-service-search]").value="";
    hrRegisterFields_();if(!d.open)d.showModal();hrRegisterRender_();
  });
  d.addEventListener("close",()=>{hrRegisterRows_=[];hrRegisterHeaders_=[];d.querySelector("[data-service-results]").textContent="";d.querySelector("[data-service-status]").textContent="";d.querySelector("[data-service-fields]").textContent="";});
  d.querySelector("[data-service-search]").addEventListener("input",hrRegisterRender_);
  d.querySelector("[data-service-horizon]").addEventListener("change",hrRegisterRender_);
  d.querySelector("[data-service-fields]").addEventListener("change",hrRegisterRender_);
  d.querySelector("[data-service-export]").addEventListener("click",hrRegisterCsv_);
  d.addEventListener("input",event=>{
    const input=event.target.closest("[data-service-sanction]");if(!input||!state.token||hrRegisterMode_!=="strength")return;
    const i=Number(input.dataset.serviceSanction),row=hrRegisterRows_[i];if(!row)return;
    const raw=input.value.trim(),value=Number(raw);
    if(input.validity.badInput||raw&&(!Number.isInteger(value)||value<0||value>1000000)){input.setCustomValidity("Enter a whole number from 0 to 1000000");input.reportValidity();return;}
    input.setCustomValidity("");
    if(raw)hrRegisterSanction_.set(row.key,value);else hrRegisterSanction_.delete(row.key);
    row.cells[6]=raw?String(value):"";row.cells[7]=raw?String(value-row.local):"Not assessed";
    const cell=d.querySelector('[data-service-difference="'+i+'"]');if(cell)cell.textContent=row.cells[7];
  });
  d.addEventListener("click",event=>{
    if(!state.token||refs.dashboardView.hidden)return;
    const mode=event.target.closest("[data-service-mode]");
    if(mode){if(hrPostingBusy_||hrSanctionBusy_||hrReviewBusy_)return;if(mode.dataset.serviceMode==="posting-history"&&!hrPostingEnabled_())return;if(["macp","apar"].includes(mode.dataset.serviceMode)&&!hrReviewEnabled_(mode.dataset.serviceMode))return;hrRegisterMode_=mode.dataset.serviceMode;d.querySelector("[data-service-search]").value="";d.querySelector("[data-sanction-form]").hidden=true;d.querySelector("[data-review-form]").hidden=true;hrRegisterFields_();hrRegisterRender_();if(hrRegisterMode_==="strength"&&hrSanctionEnabled_())hrSanctionLoad_();if(hrReviewEnabled_(hrRegisterMode_))hrReviewLoad_(hrRegisterMode_);if(hrRegisterMode_==="posting-history")hrPostingLoad_();return;}
    if(event.target.closest("[data-service-fr56]")){if(hrPostingBusy_||hrSanctionBusy_||hrReviewBusy_)return;const button=document.getElementById("fr56Open");if(button&&!button.hidden&&!button.disabled){d.close();button.click();}return;}
    if(event.target.closest("[data-service-clear-sanction]")){hrRegisterSanction_.clear();hrRegisterRender_();return;}
    const open=event.target.closest("[data-service-open]");if(!open)return;
    const row=hrRegisterRows_[Number(open.dataset.serviceOpen)];
    const employee=row&&row.code?state.employees.find(e=>String(e["Employee Code"]||"")===row.code):null;
    if(employee){d.close();openEmployeeDetails(employee);}else showToast("Employee record not found.",true);
  });
}
document.addEventListener("DOMContentLoaded",hrRegisterInit_);

/* Pending-work workspace. Legacy work lines remain valid; optional metadata is stored
   on the same line and saved only by the existing authorized employee editor. */
let hrWorkRows_=[];
let hrWorkEditing_=null;
function hrWorkParse_(raw,completed=false){
  let line=String(raw||"").trim();
  let completedOn="";
  if(completed){
    const prefix=line.match(/^Completed on (.+?)\s+[—–-]\s+(.+)$/i);
    if(prefix){
      let iso=toIsoDate(prefix[1]);
      const english=prefix[1].match(/^(\d{1,2})\s+([A-Za-z]{3,4})\s+(\d{4})$/);
      if(english&&!iso){const month=["jan","feb","mar","apr","may","jun","jul","aug","sep","oct","nov","dec"].indexOf(english[2].toLowerCase().slice(0,3))+1;if(month)iso=english[3]+"-"+String(month).padStart(2,"0")+"-"+english[1].padStart(2,"0");}
      if(hrProfileDate_(iso)){completedOn=iso;line=prefix[2];}
    }
  }
  const match=line.match(/^(.*?)\s+\[HRW1;P=(H|N|L|U);S=(P|I|W|U);D=(\d{4}-\d{2}-\d{2}|-)\]$/);
  if(!match||!match[1].trim()||(match[4]!=="-"&&!hrProfileDate_(match[4])))return {subject:line,priority:"U",status:completed?"C":"U",due:"",...(completed?{completedOn}:{})};
  return {subject:match[1],priority:match[2],status:completed?"C":match[3],due:match[4]==="-"?"":match[4],...(completed?{completedOn}:{})};
}
function hrWorkEncode_(subject,priority,status,due){
  if(!subject.trim()||/[\r\n]/.test(subject)||!["H","N","L","U"].includes(priority)||!["P","I","W","U"].includes(status)||due&&!hrProfileDate_(due))throw Error("Enter a one-line subject, valid status, priority and date.");
  if(priority==="U"&&status==="U"&&!due)return subject.trim();
  return subject.trim()+" [HRW1;P="+priority+";S="+status+";D="+(due||"-")+"]";
}
function hrWorkLabels_(record){
  return {priority:({H:"High",N:"Normal",L:"Low",U:"Not set"})[record.priority],status:({P:"Pending",I:"In progress",W:"Awaiting action",U:"Unclassified",C:"Completed"})[record.status]};
}
function hrWorkReset_(){
  hrWorkRows_=[];hrWorkEditing_=null;
  const d=document.getElementById("hrWorkDialog");
  if(d){if(d.open)d.close();d.querySelector("[data-work-results]").textContent="";d.querySelector("[data-work-summary]").textContent="";d.querySelector("[data-work-status]").textContent="";d.querySelector("[data-work-search]").value="";const form=d.querySelector("[data-work-form]");form.reset();form.hidden=true;form.querySelector("[data-work-employee]").textContent="";}
}
function hrWorkBuild_(employees,pendingKey,historyKey,today){
  const rows=[];
  for(const e of employees){
    for(const [key,completed] of [[pendingKey,false],[historyKey,true]]){
      if(!key)continue;
      const source=String(e[key]||"");
      source.split(/\r?\n/).forEach((raw,index)=>{
        if(!raw.trim())return;
        const item=hrWorkParse_(raw,completed);
        rows.push({...item,raw,index,source,key,code:String(e["Employee Code"]||""),name:String(e["Employee Name"]||"Not recorded"),designation:String(e.Designation||""),strength:strengthStatus(e),days:hrAttentionDays_(item.due,today)});
      });
    }
  }
  return rows.sort((a,b)=>Number(a.status==="C")-Number(b.status==="C")||(a.status==="C"&&b.status==="C"?String(b.completedOn||"").localeCompare(String(a.completedOn||"")):((a.days??Infinity)-(b.days??Infinity))||Number(b.priority==="H")-Number(a.priority==="H"))||a.name.localeCompare(b.name));
}
function hrWorkRender_(){
  const d=document.getElementById("hrWorkDialog");if(!d||!d.open||!state.token||refs.dashboardView.hidden)return;
  const key=pendingWorkColumnKey(),history=completedWorkHistoryColumnKey(),loaded=Boolean(state.attentionEmployeeLoadedAt),admin=state.role==="admin";
  const all=loaded?hrWorkBuild_(state.employees,key,history,hrProfileDate_(hrRetirementToday_())).concat(hrPermanentHistoryRows_()):[];
  const active=all.filter(row=>row.status!=="C"),past=active.filter(row=>row.days!==null&&row.days<0),high=active.filter(row=>row.priority==="H");
  d.querySelector("[data-work-summary]").innerHTML=[["Open",active.length],["In progress",active.filter(row=>row.status==="I").length],["High priority",high.length],["Past due",past.length],["Completed",all.length-active.length]].map(([label,count])=>'<div><small>'+label+'</small><strong>'+count+'</strong></div>').join("");
  d.querySelector("[data-work-status]").textContent=(!loaded?"Directory not loaded; close and use Refresh.":!key?"Pending Work column is not configured; use Manage columns.":"Using latest loaded employee records.")+" • "+(history?"Completed history configured.":"Completed history not yet configured.")+" • "+(hrHistoryEnabled_()?(hrPermanentHistoryLoaded_?"Permanent register loaded.":"Permanent register not loaded; use Refresh history."):"Legacy history: 500 characters per employee; permanent register requires backend update.");
  d.querySelector("[data-work-add]").hidden=!admin||!loaded||!key;
  d.querySelector("[data-work-refresh]").hidden=!hrHistoryEnabled_();
  const search=d.querySelector("[data-work-search]").value.trim().toLowerCase(),filter=d.querySelector("[data-work-filter]").value,priority=d.querySelector("[data-work-priority-filter]").value;
  const from=d.querySelector("[data-work-from]").value,to=d.querySelector("[data-work-to]").value;
  const dateRange=Boolean(from||to);
  hrWorkRows_=all.filter(row=>(filter==="all"||filter==="open"&&row.status!=="C"||filter==="overdue"&&row.status!=="C"&&row.days!==null&&row.days<0||row.status===filter)&&(!priority||row.priority===priority)&&(!dateRange||row.status==="C"&&row.completedOn&&(!from||row.completedOn>=from)&&(!to||row.completedOn<=to))&&(!search||[row.name,row.code,row.designation,row.subject,row.due,row.completedOn,row.completedBy].join(" ").toLowerCase().includes(search)));
  hrWorkRows_.sort((a,b)=>a.status==="C"&&b.status==="C"?String(b.completedOn||"").localeCompare(String(a.completedOn||"")):Number(a.status==="C")-Number(b.status==="C"));
  d.querySelector("[data-work-matches]").textContent=hrWorkRows_.length+" matching items"+(dateRange?" · Dated completed records only":"")+(hrPermanentHistoryTruncated_?" · Permanent register result limited to latest 5000":"");
  d.querySelector("[data-work-export]").disabled=!hrWorkRows_.length;
  const xlsx=d.querySelector("[data-work-xlsx]");if(xlsx)xlsx.disabled=!hrWorkRows_.length;
  const target=d.querySelector("[data-work-results]");
  target.innerHTML=hrWorkRows_.length?hrWorkRows_.map((row,i)=>{
    const labels=hrWorkLabels_(row),due=row.status==="C"?"Completed: "+(row.completedOn?formatDate(row.completedOn):"Date not recorded")+(row.due?" · Due "+formatDate(row.due):""):(row.due?formatDate(row.due):"No due date"),past=row.status!=="C"&&row.days!==null&&row.days<0;
    return '<article class="hr-work-row"><div><small>'+escapeHtml(row.name+" · "+row.designation+" · "+row.strength)+'</small><strong>'+escapeHtml(row.subject)+'</strong><p>'+escapeHtml(labels.status+" · "+labels.priority+" priority"+(row.completedBy?" · "+row.completedBy:""))+'</p></div><div class="'+(past?"hr-work-past":"")+'">'+escapeHtml(due)+(past?" · Past due":"")+'</div><div class="hr-work-actions"><button type="button" data-work-profile="'+i+'"'+(!row.code?" disabled":"")+'>Profile</button>'+(admin&&row.code&&row.status!=="C"?'<button type="button" data-work-edit="'+i+'">Edit item</button><button type="button" data-work-archive="'+i+'">Complete</button>':"")+'</div></article>';
  }).join(""):'<p class="hr-work-empty">No matching work items in available records.</p>';
}
function hrWorkEdit_(row){
  const d=document.getElementById("hrWorkDialog"),form=d.querySelector("[data-work-form]"),employee=form.querySelector("[data-work-employee]");
  if(state.role!=="admin"||!state.token||!pendingWorkColumnKey())return;
  hrWorkEditing_=row||null;form.reset();employee.textContent="";
  for(const e of state.employees){
    const code=String(e["Employee Code"]||"");if(!code)continue;
    const option=document.createElement("option");option.value=code;option.textContent=String(e["Employee Name"]||code)+" · "+code;employee.append(option);
  }
  employee.disabled=Boolean(row);
  if(row){employee.value=row.code;form.elements.subject.value=row.subject;form.elements.priority.value=row.priority;form.elements.progress.value=row.status;form.elements.due.value=row.due;}
  form.querySelector("[data-work-error]").textContent="";form.hidden=false;form.elements.subject.focus();
}
function hrWorkOpenEditor_(employee){
  if(!state.token||state.role!=="admin"||refs.dashboardView.hidden||refs.employeeDialog.open)return false;
  if(state.inlineEditCode){showToast("Finish or cancel the current inline edit before changing pending work.",true);return false;}
  if(!employee||!state.customColumns.some(col=>col.key===pendingWorkColumnKey())){showToast("Pending Work must be an existing editable custom column.",true);return false;}
  document.getElementById("hrWorkDialog").close();openEmployeeDialog(employee);return true;
}
function hrWorkDraft_(event){
  event.preventDefault();
  const d=document.getElementById("hrWorkDialog"),form=d.querySelector("[data-work-form]"),error=form.querySelector("[data-work-error]");
  if(state.role!=="admin"||!state.token||!d.open)return;
  try{
    const code=form.elements.employee.value,key=pendingWorkColumnKey();
    const employee=state.employees.find(e=>String(e["Employee Code"]||"")===code&&code);
    if(!employee||!key)throw Error("Select an employee with a valid code and Pending Work column.");
    const source=String(employee[key]||""),line=hrWorkEncode_(form.elements.subject.value,form.elements.priority.value,form.elements.progress.value,form.elements.due.value);
    if(hrWorkEditing_&&(hrWorkEditing_.source!==source||hrWorkEditing_.key!==key||hrWorkEditing_.code!==code))throw Error("The source changed. Reopen the work item before editing.");
    const lines=source?source.split(/\r?\n/):[];
    if(hrWorkEditing_)lines[hrWorkEditing_.index]=line;else lines.push(line);
    const draft=lines.join("\n");if(draft.length>500)throw Error("Pending Work exceeds the existing 500-character field limit. Shorten the item or archive completed work first.");
    if(!hrWorkOpenEditor_(employee))return;
    const field=customEmployeeField(key);if(!field){showToast("Pending Work editor unavailable. No change saved.",true);return;}
    field.value=draft;renderPendingWorkArchiveTools(true);field.focus();showToast("Work item prepared. Choose Save employee to commit it.");
  }catch(e){error.textContent=String(e.message||e);}
}
function hrWorkArchive_(row){
  if(state.role!=="admin"||!state.token||!row||row.status==="C")return;
  const employee=state.employees.find(e=>String(e["Employee Code"]||"")===row.code&&row.code),key=pendingWorkColumnKey();
  if(!employee||row.key!==key||String(employee[key]||"")!==row.source){showToast("Record changed; reopen the workspace.",true);return;}
  const index=row.source.split(/\r?\n/).slice(0,row.index).filter(line=>line.trim()).length;
  if(hrHistoryEnabled_()) { hrPermanentComplete_(row); return; }
  if(!hrWorkOpenEditor_(employee))return;
  openPendingWorkArchive();
  const checkbox=refs.pendingWorkItemList.querySelector('[data-pending-work-index="'+index+'"]');
  if(checkbox){checkbox.checked=true;updateMoveCompletedWorkButton();showToast("Item selected. Move it to completed, then Save employee.");}
}
function hrWorkInit_(){
  const d=document.getElementById("hrWorkDialog"),launch=document.getElementById("hrWorkButton");if(!d||!launch)return;
  const form=d.querySelector("[data-work-form]");
  launch.addEventListener("click",()=>{if(!state.token||refs.dashboardView.hidden)return;if(isMobileSidebarWidth())closeMobileSidebar();form.hidden=true;form.reset();hrWorkEditing_=null;d.querySelector("[data-work-search]").value="";d.querySelector("[data-work-filter]").value="open";d.querySelector("[data-work-priority-filter]").value="";d.querySelector("[data-work-from]").value="";d.querySelector("[data-work-to]").value="";if(!d.open)d.showModal();hrWorkRender_();if(hrHistoryEnabled_())hrPermanentHistoryLoad_();});
  d.addEventListener("close",()=>{hrWorkRows_=[];hrWorkEditing_=null;form.reset();form.hidden=true;form.querySelector("[data-work-employee]").textContent="";form.querySelector("[data-work-error]").textContent="";d.querySelector("[data-work-results]").textContent="";d.querySelector("[data-work-summary]").textContent="";d.querySelector("[data-work-status]").textContent="";});
  d.querySelector("[data-work-search]").addEventListener("input",hrWorkRender_);
  d.querySelector("[data-work-filter]").addEventListener("change",hrWorkRender_);
  d.querySelector("[data-work-priority-filter]").addEventListener("change",hrWorkRender_);
  for(const selector of ["[data-work-from]","[data-work-to]"])d.querySelector(selector).addEventListener("change",()=>{d.querySelector("[data-work-filter]").value="C";hrWorkRender_();});
  d.querySelector("[data-work-history]").addEventListener("click",()=>{d.querySelector("[data-work-filter]").value="C";hrWorkRender_();if(hrHistoryEnabled_())hrPermanentHistoryLoad_();});
  d.querySelector("[data-work-refresh]").addEventListener("click",()=>hrPermanentHistoryLoad_());
  d.querySelector("[data-work-export]").addEventListener("click",hrWorkExport_);
  form.addEventListener("submit",hrWorkDraft_);
  d.addEventListener("click",event=>{
    if(!state.token||refs.dashboardView.hidden)return;
    if(event.target.closest("[data-work-add]")){hrWorkEdit_(null);return;}
    if(event.target.closest("[data-work-cancel]")){form.hidden=true;hrWorkEditing_=null;return;}
    const b=event.target.closest("[data-work-profile],[data-work-edit],[data-work-archive]");if(!b)return;
    const row=hrWorkRows_[Number(b.dataset.workProfile??b.dataset.workEdit??b.dataset.workArchive)];if(!row)return;
    if(b.hasAttribute("data-work-edit"))hrWorkEdit_(row);
    else if(b.hasAttribute("data-work-archive"))hrWorkArchive_(row);
    else {const employee=state.employees.find(e=>String(e["Employee Code"]||"")===row.code&&row.code);if(employee){d.close();openEmployeeDetails(employee);}}
  });
}
document.addEventListener("DOMContentLoaded",hrWorkInit_);


/* Alert overview: aggregate already-authorized API responses in volatile memory.
   No extra polling, external notification, localStorage or database write. */
let hrAlertSources_={employee:null,reminder:null,diary:null};
let hrAlertSequence_=0;
let hrAlertSession_="";
let hrAlertTimer_=0;
function hrAlertReset_(){
  hrAlertSources_={employee:null,reminder:null,diary:null};hrAlertSession_="";
  clearInterval(hrAlertTimer_);hrAlertTimer_=0;
  const box=document.getElementById("hrAlertStrip");
  if(box){box.hidden=true;box.querySelector("[data-alert-coverage]").textContent="";box.querySelectorAll("[data-alert-count]").forEach(el=>el.textContent="—");}
}
function hrAlertTicket_(action,token){
  if(!token)return null;
  const group=["getStickyNotes","saveStickyNote","completeStickyNote","deleteStickyNote"].includes(action)?"reminder":["getDiaryEntries","saveDiaryEntry","deleteDiaryEntry"].includes(action)?"diary":"";
  return group?{group,token,sequence:++hrAlertSequence_}:null;
}
function hrAlertAccept_(ticket,payload){
  if(!ticket||ticket.token!==state.token||!state.token||!refs.dashboardView||refs.dashboardView.hidden)return;
  if(hrAlertSession_!==ticket.token){hrAlertReset_();hrAlertSession_=ticket.token;}
  const key=ticket.group,items=payload[key==="employee"?"employees":key==="reminder"?"notes":"entries"];
  if(!Array.isArray(items))return;
  const previous=hrAlertSources_[key];if(previous&&previous.sequence>ticket.sequence)return;
  let pendingKey="";
  if(key==="employee"){
    pendingKey=pendingWorkColumnKey();
  }
  hrAlertSources_[key]={items,sequence:ticket.sequence,at:Date.now(),pendingKey};
  if(key!=="employee"&&refs.reportDialog?.open&&refs.reportType.value==="admin-attention")hrReportInvalidate_();
  hrAlertRender_();
  if(!hrAlertTimer_)hrAlertTimer_=setInterval(()=>{if(!document.hidden)hrAlertRender_();},60000);
}
function hrAlertMatches_(row,category){
  if(category==="all")return true;
  const deadline=["pending","reminder","followup"].includes(row.category);
  if(category==="overdue")return deadline&&row.days!==null&&row.days<0;
  if(category==="today")return row.category!=="verify"&&row.days===0;
  if(category==="next7")return row.category!=="verify"&&row.days!==null&&row.days>=0&&row.days<=7;
  if(category==="next30")return row.category!=="verify"&&row.days!==null&&row.days>=0&&row.days<=30;
  if(category==="high")return row.category==="pending"&&row.priority==="H";
  return row.category===category;
}
function hrAlertRows_(){
  const sources=hrAlertSources_;
  return hrAttentionBuild_(sources.employee?.items||[],sources.reminder?.items||[],sources.diary?.items||[],sources.employee?.pendingKey||"",hrProfileDate_(hrRetirementToday_()));
}
function hrAlertRender_(){
  const box=document.getElementById("hrAlertStrip");
  if(!box||!state.token||state.token!==hrAlertSession_||!refs.dashboardView||refs.dashboardView.hidden)return;
  const rows=hrAlertRows_(),sources=hrAlertSources_,count=Object.values(sources).filter(Boolean).length;
  try { hrNoticeRender_(rows); } catch (_) { /* Optional display must not block alerts. */ }
  box.hidden=false;
  for(const button of box.querySelectorAll("[data-alert-filter]")){
    const key=button.dataset.alertFilter,n=rows.filter(row=>hrAlertMatches_(row,key)).length;
    const el=button.querySelector("[data-alert-count]"),value=count?String(n):"—";
    if(el.textContent!==value)el.textContent=value;
    button.classList.toggle("has-alert",n>0);
  }
  const coverage=count+"/3 sources loaded"+(sources.employee&&!sources.employee.pendingKey?" · Pending Work not configured":"")+" · Last loaded data";
  const el=box.querySelector("[data-alert-coverage]");if(el.textContent!==coverage)el.textContent=coverage;
  el.title=Object.entries(sources).map(([key,value])=>key+": "+(value?new Date(value.at).toLocaleString("en-IN"):"not loaded")).join(" | ");
}
function hrAttentionOpen_(category){
  const dialog=document.getElementById("hrAttentionDialog");
  if(!dialog||!state.token||refs.dashboardView.hidden)return;
  if(isMobileSidebarWidth())closeMobileSidebar();
  hrAttentionCategory_=category;dialog.querySelector("[data-attention-search]").value="";
  if(!dialog.open)dialog.showModal();
  hrAttentionLoad_();
}
function hrAlertInit_(){
  const box=document.getElementById("hrAlertStrip");if(!box)return;
  box.addEventListener("click",event=>{
    const button=event.target.closest("[data-alert-filter]");if(button)hrAttentionOpen_(button.dataset.alertFilter);
  });
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)hrAlertRender_();});
  window.addEventListener("focus",hrAlertRender_);
}
document.addEventListener("DOMContentLoaded",hrAlertInit_);


/* Reusable establishment and work reports, rendered by the existing print engine. */
function hrAdminReportSpec_(type){
  const workHeaders=["Employee","Employee code","Designation","Work subject","Progress","Priority","Recorded due date"];
  const attentionHeaders=["Category","Subject / employee","Details","Recorded date","Days remaining"];
  const specs={
    "admin-strength":{title:"Group & designation-wise working strength",headers:["Group","Designation","Present (local)","Present (other office)","Exited","Status unclear"]},
    "admin-vacancy":{title:"Sanctioned strength planning statement",headers:["Group","Designation","Present (local)","Present (other office)","Exited","Status unclear","Sanctioned local posts","Difference (sanctioned − local)","Order reference","Effective date"]},
    "admin-retirement":{title:"Retirement review — next 12 months",headers:["Employee","Code","Designation","Strength status","Recorded retirement","Time remaining"]},
    "admin-sensitive":{title:"Post classification & office tenure",headers:["Employee","Code","Designation","Strength status","Post classification","Office joining","Office tenure (not post tenure)"]},
    "admin-work":{title:"Open pending-work statement",headers:workHeaders},
    "admin-overdue":{title:"Past-due pending-work statement",headers:workHeaders},
    "admin-completed":{title:"Recorded completed-work history",headers:[...workHeaders,"Completed on","Completed by","Source"]},
    "admin-attention":{title:"Administrative attention statement",headers:attentionHeaders},
    "admin-record-check":{title:"Employee record verification statement",headers:attentionHeaders}
  };
  return Object.prototype.hasOwnProperty.call(specs,type)?specs[type]:null;
}
function hrAdminCsvSafe_(value){
  const s=String(value??"");
  return csvEscape(/^[\s]*[=+@\-\t\r]/.test(s)&&!/^-\d+(?:\.\d+)?$/.test(s)?"'"+s:s);
}
function hrAdminReportReset_(){
  hrReportGeneratedSignature_ = "";
  const xlsx=document.getElementById("hrReportXlsx");if(xlsx)xlsx.disabled=true;
  if(refs.reportDialog?.open)refs.reportDialog.close();
  state.reportRows=[];state.reportColumns=[];state.reportTitle="";state.reportCriteria="";
  if(refs.reportTableHead)refs.reportTableHead.textContent="";
  if(refs.reportTableBody)refs.reportTableBody.textContent="";
  if(refs.reportTitle)refs.reportTitle.textContent="";
  if(refs.reportCriteria)refs.reportCriteria.textContent="";
  if(refs.reportCount)refs.reportCount.textContent="";
  const field=document.getElementById("hrAdminReportSearch");if(field)field.value="";
}
function hrAdminReportGenerate_(){
  const type=refs.reportType.value,spec=hrAdminReportSpec_(type);
  if(!spec||!state.token||refs.dashboardView.hidden)return;
  if(type==="admin-completed"&&hrHistoryEnabled_()&&!hrPermanentHistoryLoaded_){hrReportInvalidate_();showToast("Open Pending Work Centre and refresh permanent history before generating the completed-work report.",true);return;}
  if(type==="admin-vacancy"&&(!hrSanctionEnabled_()||!hrSanctionLoaded_)){hrReportInvalidate_();showToast("Enable the optional module and load Strength register first.",true);return;}
  const loaded=Boolean(state.attentionEmployeeLoadedAt),employees=loaded?state.employees:[],today=hrProfileDate_(hrRetirementToday_());
  let rows=[],basis=loaded?"Employee directory loaded "+new Date(state.attentionEmployeeLoadedAt).toLocaleString("en-IN")+".":"Employee directory unavailable; refresh before using this statement.";
  if(type==="admin-strength"||type==="admin-vacancy"){
    rows=hrRegisterBuild_("strength",employees,today).rows.map(row=>({cells:row.cells.slice(0,type==="admin-strength"?6:10)}));
    basis+=" Based on recorded strength status. Present (local) excludes Present Oth Off.";
    if(type==="admin-vacancy")basis+=" Saved local sanctioned figures and order references from the optional register. Unentered values are not assessed; differences are not certified vacancies.";
  }else if(type==="admin-retirement"||type==="admin-sensitive"){
    rows=hrRegisterBuild_(type==="admin-retirement"?"retirement":"sensitive",employees,today,[],365).rows;
    basis+=type==="admin-retirement"?" Present and Present Oth Off; passed or invalid dates retained for verification.":" Office tenure is not sensitive-post tenure; no rotation deadline inferred.";
  }else if(["admin-work","admin-overdue","admin-completed"].includes(type)){
    const pending=pendingWorkColumnKey(),history=completedWorkHistoryColumnKey();
    if(type==="admin-completed"&&!history)basis+=" Completed history column not configured.";
    if(type!=="admin-completed"&&!pending)basis+=" Pending Work column not configured.";
    rows=hrWorkBuild_(employees,pending,history,today).concat(type==="admin-completed"?hrPermanentHistoryRows_():[]).filter(row=>type==="admin-completed"?row.status==="C":row.status!=="C"&&(type!=="admin-overdue"||row.days!==null&&row.days<0)).map(row=>{
      const labels=hrWorkLabels_(row);
      return {cells:[row.name,row.code,row.designation,row.subject,labels.status,labels.priority,row.due?formatDate(row.due):"Not set",...(type==="admin-completed"?[row.completedOn?formatDate(row.completedOn):"Not recorded",row.completedBy||"Not recorded",row.permanent?"Permanent register":"Legacy history"]:[])]};
    });
    basis+=" Existing work entries only; legacy entries may lack dates and priorities.";
    if(type==="admin-completed"&&hrHistoryEnabled_())basis+=hrPermanentHistoryLoaded_?" Permanent register included"+(hrPermanentHistoryTruncated_?" (latest 5000 only).":"."):" Permanent register not loaded; open Pending Work Centre and Refresh history before generating a combined statement.";
  }else{
    const sources=hrAlertSources_,pending=pendingWorkColumnKey();
    const validSession=hrAlertSession_===state.token;
    const notes=validSession&&sources.reminder?sources.reminder.items:[],diary=validSession&&sources.diary?sources.diary.items:[];
    const categories={retirement:"Retirement",pending:"Pending work",reminder:"Reminder",followup:"Diary follow-up",verify:"Record check"};
    const items=hrAttentionBuild_(employees,type==="admin-record-check"?[]:notes,type==="admin-record-check"?[]:diary,pending,today);
    rows=items.filter(row=>type!=="admin-record-check"||row.category==="verify").map(row=>({cells:[categories[row.category]||row.category,row.title,row.detail,row.due?formatDate(row.due):"Not set",row.days===null?"Not applicable":String(row.days)]}));
    if(type==="admin-attention")basis+=" Reminders: "+(validSession&&sources.reminder?"loaded "+new Date(sources.reminder.at).toLocaleString("en-IN"):"unavailable")+"; Diary: "+(validSession&&sources.diary?"loaded "+new Date(sources.diary.at).toLocaleString("en-IN"):"unavailable")+". Missing sources are excluded; refresh Attention Centre for current reminders and diary.";
    basis+=" Recorded dates and verification flags only; no statutory determination.";
  }
  const search=(document.getElementById("hrAdminReportSearch")?.value||"").trim().toLowerCase();
  if(search){rows=rows.filter(row=>row.cells.join(" ").toLowerCase().includes(search));basis+=" Search: "+search+".";}
  state.reportRows=rows;
  state.reportColumns=reportColumns(type,today);
  state.reportTitle=spec.title;
  state.reportCriteria="Reference date: "+formatDate(hrRetirementToday_())+". "+basis;
  state.reportType=type;
  hrReportGeneratedSignature_=hrReportSignature_();
  renderReport();
  updateReportHeaderFooterDisplay();
}
function hrAdminReportInit_(){
  const search=document.getElementById("hrAdminReportSearch");
  if(search)search.addEventListener("input",debounce(()=>{if(refs.reportDialog.open&&hrAdminReportSpec_(refs.reportType.value))generateReport();},160));
  const form=document.getElementById("reportForm");
  if(form)form.addEventListener("reset",()=>{if(search)search.value="";});
}
document.addEventListener("DOMContentLoaded",hrAdminReportInit_);


/* Security and data health safeguards. Backend permissions remain authoritative. */
function hrSecureRequestId_(){
  if(globalThis.crypto?.randomUUID)return globalThis.crypto.randomUUID();
  if(globalThis.crypto?.getRandomValues){
    const bytes=new Uint8Array(16);globalThis.crypto.getRandomValues(bytes);
    return Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");
  }
  throw Object.assign(new Error("A secure browser context is required."),{code:"SECURE_CONTEXT_REQUIRED"});
}
function hrTrustedApiOrigin_(origin){
  try{
    const url=new URL(origin),host=url.hostname;
    return url.protocol==="https:"&&!url.port&&!url.username&&!url.password&&url.origin===origin&&
      (host==="script.google.com"||host==="script.googleusercontent.com"||host.endsWith("-script.googleusercontent.com")||host.endsWith(".script.googleusercontent.com"));
  }catch(_){return false;}
}
function hrTrustedApiMessage_(event,frame){
  if(!frame||!event.source||!hrTrustedApiOrigin_(event.origin))return false;
  // Apps Script HtmlService can post from a nested sandbox iframe. Cross-origin
  // WindowProxy.parent is accessible; require the sender to belong to our request frame.
  try{
    let source=event.source;
    for(let depth=0;source&&depth<12;depth++){
      if(source===frame)return true;
      const parent=source.parent;
      if(!parent||parent===source)return false;
      source=parent;
    }
  }catch(_){return false;}
  return false;
}
function hrTrustedBackupUrl_(value){
  try{const url=new URL(value);return url.protocol==="https:"&&!url.port&&!url.username&&!url.password&&["drive.google.com","docs.google.com"].includes(url.hostname);}catch(_){return false;}
}
function hrIntegrityBuild_(employees,today){
  const rows=[],seen=new Map();
  const add=(severity,code,name,issue)=>rows.push({severity,code,name,issue});
  for(const employee of employees){
    const code=String(employee["Employee Code"]||"").trim(),name=String(employee["Employee Name"]||"Not recorded");
    if(!code)add("Review",code,name,"Employee code missing");
    else {const key=code.toLowerCase();seen.set(key,(seen.get(key)||[]).concat({code,name}));}
    if(!String(employee["Employee Name"]||"").trim())add("Review",code,name,"Employee name missing");
    if(!String(employee.Designation||"").trim())add("Review",code,name,"Designation missing");
    const status=hrRecordedStrength_(employee);
    if(status==="Not set"||!STRENGTH_STATUSES.includes(status))add("Review",code,name,"Strength status missing or unrecognised");
    const fields=[["Birth",employee.DoB],["Government joining",employee["DoJ Govt"]],["Office joining",employee["DoJ in Current Office"]||employee["DoJ in ADG"]],["Retirement",employee.DoR],["Relieving",employee["Relieving Date"]]];
    const dates=fields.map(([label,value])=>{const d=hrProfileDate_(value);if(String(value||"").trim()&&!d)add("Review",code,name,label+" date invalid");return d;});
    const [birth,joining,office,retirement,relieving]=dates;
    if(birth&&joining&&joining<birth)add("Review",code,name,"Government joining precedes birth");
    if(joining&&office&&office<joining)add("Review",code,name,"Office joining precedes Government joining");
    if(office&&relieving&&relieving<office)add("Review",code,name,"Relieving precedes office joining");
    if(joining&&retirement&&retirement<joining)add("Review",code,name,"Retirement precedes Government joining");
    if(today&&isPresentStrengthStatus(status)){
      if(retirement&&retirement<today)add("Review",code,name,"Present status with retirement date in past");
      if(!retirement)add("Review",code,name,"Present status without valid retirement date");
      if(office&&office>today)add("Review",code,name,"Present status with future office joining date");
    }
  }
  for(const group of seen.values())if(group.length>1)for(const e of group)add("Duplicate",e.code,e.name,"Employee code repeated (case-insensitive check)");
  return rows.sort((a,b)=>Number(b.severity==="Duplicate")-Number(a.severity==="Duplicate")||a.name.localeCompare(b.name)||a.issue.localeCompare(b.issue));
}
function hrHealthReset_(){
  document.querySelectorAll("dialog[data-audit-busy]").forEach(d=>hrAuditDialogBusy_(d,false));
  hrReminderAvailable_=false;hrReminderApply_(false);hrReminderClear_();
  hrMobileReset_();
  hrGlobalSearchReset_();
  hrServicePrintReset_();
  hrLayoutSessionReset_();
  hrAdminReset_();
  hrBackupCentreReset_();
  hrRetirementViewDay_="";state.attentionEmployeeLoadedAt=0;
  hrPermanentHistoryReset_();
  hrDirectoryLoadSequence_++;
  if(refs.loadingOverlay)refs.loadingOverlay.hidden=true;
  clearTimeout(state.leftPanelCountsLoadTimer);state.leftPanelCountsLoadTimer=0;
  state.hrBackupAcknowledgedAt=0;
  state.diaryEntries=[];state.fileRecords=[];state.employees=[];state.filtered=[];state.stickyNotes=[];state.namedFilterViews=[];
  state.employeeSearchIndex=new WeakMap();
  document.body.classList.remove("printing-report","printing-diary");
  const health=document.getElementById("hrHealthDialog");
  if(health){health.querySelector("[data-health-results]").textContent="";health.querySelector("[data-health-summary]").textContent="";health.querySelector("[data-health-meta]").textContent="";health.querySelector("[data-health-search]").value="";}
  for(const d of document.querySelectorAll("dialog[open]"))d.close();
  for(const id of ["tableBody","diaryEntryList","sidebarQuickDiaryList","stickyActiveList","stickyCompletedList","fileRecordList","diaryCalendarGrid","diaryCalendarDayEntries","diaryPrintList","diaryEmployeeSuggestions","savedFilterViewList","pendingWorkItemList","completedWorkHistoryList","inlineWorkItemList","inlineWorkHistoryList","stickyFocusTitle","stickyFocusDetails","stickyFocusDue","statCardGrid"]){
    const el=document.getElementById(id);if(el)el.textContent="";
  }
  if(refs.employeeForm)refs.employeeForm.reset();
  if(refs.customEmployeeFields)refs.customEmployeeFields.textContent="";
  if(refs.diaryEntryForm)refs.diaryEntryForm.reset();
  if(refs.stickyNoteForm)refs.stickyNoteForm.reset();
  if(refs.fileRecordForm)refs.fileRecordForm.reset();
  if(refs.sidebarQuickDiaryForm)refs.sidebarQuickDiaryForm.reset();
  for(const id of ["stickyActiveCount","stickyCompletedCount","stickySideCount","workDiaryCount","fileRegisterCount"]) { const el=document.getElementById(id);if(el)el.textContent="—"; }
  if(refs.lastUpdated)refs.lastUpdated.textContent="Not yet refreshed";
}
function hrHealthRender_(){
  const d=document.getElementById("hrHealthDialog");
  if(!d?.open||state.role!=="admin"||!state.token||refs.dashboardView.hidden)return;
  const loaded=Boolean(state.attentionEmployeeLoadedAt),records=loaded?state.employees:[],rows=hrIntegrityBuild_(records,hrProfileDate_(hrRetirementToday_()));
  const search=d.querySelector("[data-health-search]").value.trim().toLowerCase();
  const matches=rows.filter(row=>!search||[row.code,row.name,row.issue,row.severity].join(" ").toLowerCase().includes(search));
  d.querySelector("[data-health-summary]").textContent=loaded?records.length+" employee records • "+rows.length+" review flags • "+rows.filter(row=>row.severity==="Duplicate").length+" duplicate-code flags":"Employee directory not loaded; use dashboard Refresh.";
  d.querySelector("[data-health-meta]").textContent="Frontend v"+CONFIG.FRONTEND_VERSION+" • Backend "+(state.backendVersion?"v"+state.backendVersion:"not verified")+" • "+(state.hrBackupAcknowledgedAt?"Backup acknowledged this session: "+new Date(state.hrBackupAcknowledgedAt).toLocaleString("en-IN"):"No backup acknowledgement recorded this session")+". This check does not verify backup contents or restore capability.";
  d.querySelector("[data-health-results]").innerHTML=matches.length?'<table><thead><tr><th>Check</th><th>Employee</th><th>Code</th><th>Review flag</th></tr></thead><tbody>'+matches.map(row=>'<tr><td>'+escapeHtml(row.severity)+'</td><td>'+escapeHtml(row.name)+'</td><td>'+escapeHtml(row.code)+'</td><td>'+escapeHtml(row.issue)+'</td></tr>').join("")+'</tbody></table>':'<p>'+escapeHtml(loaded?"No matching review flags in loaded data.":"Data unavailable.")+'</p>';
}
function hrHealthInit_(){
  const d=document.getElementById("hrHealthDialog"),button=document.getElementById("hrHealthButton");
  if(!d||!button)return;
  button.addEventListener("click",()=>{if(state.role!=="admin"||!state.token||refs.dashboardView.hidden)return;if(isMobileSidebarWidth())closeMobileSidebar();d.querySelector("[data-health-search]").value="";if(!d.open)d.showModal();hrHealthRender_();});
  d.querySelector("[data-health-search]").addEventListener("input",hrHealthRender_);
  d.querySelector("[data-health-refresh]").addEventListener("click",async()=>{const token=state.token;if(state.role!=="admin"||!token)return;const b=d.querySelector("[data-health-refresh]");b.disabled=true;try{await loadEmployees(true);if(token===state.token)hrHealthRender_();}catch(e){if(token===state.token)d.querySelector("[data-health-summary]").textContent="Refresh failed; previous data may be stale. "+friendlyError(e);}finally{b.disabled=false;}});
  d.querySelector("[data-health-backup]").addEventListener("click",async()=>{const token=state.token;if(state.role!=="admin"||!token)return;const b=d.querySelector("[data-health-backup]");b.disabled=true;try{await createBackup();if(token===state.token)hrHealthRender_();}finally{b.disabled=false;}});
  d.addEventListener("close",()=>{d.querySelector("[data-health-results]").textContent="";d.querySelector("[data-health-summary]").textContent="";d.querySelector("[data-health-meta]").textContent="";d.querySelector("[data-health-search]").value="";});
}
document.addEventListener("DOMContentLoaded",hrHealthInit_);


/* Prevent stale report output after report criteria or employee data change. */
let hrDirectoryLoadSequence_=0;
let hrReportGeneratedSignature_="";
function hrReportSignature_(){
  const ids=["reportType","reportReferenceDate","reportAgeMin","reportAgeMax","reportFromDate","reportToDate","reportValue","reportTextValue","hrAdminReportSearch"];
  return JSON.stringify([hrRetirementToday_(),state.attentionEmployeeLoadedAt,ids.map(id=>document.getElementById(id)?.value||""),state.reportPrintColumns,refs.reportType.value==="filtered"?[currentFilterCriteria(),state.filtered.map(e=>String(e["Employee Code"]||""))]:null]);
}
function hrReportIsCurrent_(){
  return Boolean(hrReportGeneratedSignature_)&&hrReportGeneratedSignature_===hrReportSignature_();
}
function hrReportInvalidate_(){
  hrReportGeneratedSignature_="";
  const xlsx=document.getElementById("hrReportXlsx");if(xlsx)xlsx.disabled=true;
  if(!refs.reportPrintButton||!refs.reportExportButton)return;
  refs.reportPrintButton.disabled=true;refs.reportExportButton.disabled=true;
  if(refs.reportFooterSummary)refs.reportFooterSummary.textContent="Generate report to apply current criteria";
  if(refs.reportTableWrap)refs.reportTableWrap.hidden=true;
  if(refs.reportEmptyState)refs.reportEmptyState.hidden=false;
  if(refs.reportEmptyTitle)refs.reportEmptyTitle.textContent="Report needs regeneration";
  if(refs.reportEmptyHint)refs.reportEmptyHint.textContent="Choose Generate report to preview and export the current selection.";
}
function hrReportCriteriaInit_(){
  const ids=["reportReferenceDate","reportAgeMin","reportAgeMax","reportFromDate","reportToDate","reportValue","reportTextValue","hrAdminReportSearch"];
  for(const id of ids){
    const el=document.getElementById(id);if(el){el.addEventListener("input",hrReportInvalidate_);if(id!=="hrAdminReportSearch")el.addEventListener("change",hrReportInvalidate_);}
  }
}
document.addEventListener("DOMContentLoaded",hrReportCriteriaInit_);


/* Compact workspace controls: native disclosure widgets, no new data storage. */
function hrQuickFilterCount_(){
  const count=document.getElementById("hrQuickFilterCount");
  if(!count)return;
  const selected=["groupFilter","categoryFilter","statusFilter","sensitivityFilter"].filter(id=>Boolean(document.getElementById(id)?.value)).length;
  count.textContent=selected?String(selected):"";
  count.title=selected+" active quick filters";
}
function hrCompactInit_(){
  const panels=["hrHeaderMenu","hrDirectoryTools","hrQuickFilters"].map(id=>document.getElementById(id)).filter(Boolean);
  const close=except=>panels.forEach(panel=>{if(panel!==except)panel.open=false;});
  for(const panel of panels){
    panel.addEventListener("toggle",()=>{if(panel.open)close(panel);});
    panel.addEventListener("keydown",event=>{if(event.key==="Escape"&&panel.open){event.preventDefault();event.stopPropagation();panel.open=false;panel.querySelector("summary")?.focus();}});
    panel.addEventListener("click",event=>{
      const button=event.target.closest("button");
      if(button&&!button.disabled&&panel.id!=="hrQuickFilters"){
        // Existing handlers must receive the click before its menu closes.
        setTimeout(()=>{panel.open=false;},0);
      }
    });
  }
  document.addEventListener("click",event=>{
    for(const panel of panels)if(panel.open&&!panel.contains(event.target))panel.open=false;
    const button=event.target.closest("#reportsButton,#fr56Open");
    if(button&&isMobileSidebarWidth())closeMobileSidebar();
  });
  hrQuickFilterCount_();
}
document.addEventListener("DOMContentLoaded",hrCompactInit_);


/* Permanent archive capability is advertised by the authenticated backend only. */
let hrPermanentHistory_=[],hrPermanentHistoryLoaded_=false,hrPermanentHistoryTruncated_=false,hrPermanentHistoryBusy_=false,hrPermanentHistoryGeneration_=0;
function hrHistoryEnabled_(){return Boolean(state.token&&state.role==="admin"&&state.workArchiveEnabled===true);}
function hrPermanentHistoryReset_(){hrPermanentHistoryGeneration_++;hrPermanentHistory_=[];hrPermanentHistoryLoaded_=false;hrPermanentHistoryTruncated_=false;hrPermanentHistoryBusy_=false;state.workArchiveEnabled=false;}
function hrPermanentHistoryRows_(){
  if(!hrHistoryEnabled_())return [];
  return hrPermanentHistory_.map(record=>({...hrWorkParse_(record.raw,true),status:"C",completedOn:record.completedOn||"",completedBy:record.completedBy||"",code:record.code||"",name:record.name||"",designation:record.designation||"",strength:"Archived snapshot",days:null,permanent:true}));
}
async function hrPermanentHistoryLoad_(){
  const d=document.getElementById("hrWorkDialog");if(!d?.open||!hrHistoryEnabled_()||hrPermanentHistoryBusy_)return;
  const token=state.token,generation=++hrPermanentHistoryGeneration_,button=d.querySelector("[data-work-refresh]");
  hrPermanentHistoryBusy_=true;button.disabled=true;
  hrPermanentHistoryLoaded_=false;hrPermanentHistory_=[];hrPermanentHistoryTruncated_=false;
  if(refs.reportDialog?.open&&refs.reportType.value==="admin-completed")hrReportInvalidate_();
  hrWorkRender_();
  try{
    const response=await apiRequest("getWorkArchive",{});
    if(token!==state.token||generation!==hrPermanentHistoryGeneration_)return;
    if(!Array.isArray(response.records))throw Error("Invalid permanent archive response.");
    if(!hrHistoryEnabled_())return;
    hrPermanentHistory_=response.records;hrPermanentHistoryLoaded_=true;hrPermanentHistoryTruncated_=Boolean(response.truncated);
    if(refs.reportDialog?.open&&refs.reportType.value==="admin-completed")hrReportInvalidate_();
    hrWorkRender_();
    if(response.reviewCount)showToast(response.reviewCount+" archive operation(s) require administrator review. No records were removed by this refresh.",true);
  }catch(error){if(token===state.token)showToast("Permanent history could not be refreshed: "+friendlyError(error),true);}
  finally{if(generation===hrPermanentHistoryGeneration_){hrPermanentHistoryBusy_=false;button.disabled=false;}}
}
async function hrPermanentComplete_(row){
  if(!hrHistoryEnabled_()||hrPermanentHistoryBusy_||state.inlineEditCode||refs.employeeDialog.open)return showToast("Finish the active edit or archive operation first.",true);
  if(!confirm("Complete this work item and permanently retain its original text in the archive?\n\n"+row.subject))return;
  const token=state.token,d=document.getElementById("hrWorkDialog");
  hrPermanentHistoryBusy_=true;
  try{
    const operationId=hrSecureRequestId_();
    const response=await apiRequest("completeWorkArchive",{code:row.code,key:row.key,source:row.source,index:row.index,operationId});
    if(token!==state.token)return;
    if(!response.completed)throw Error("Completion was not confirmed. Refresh records before retrying.");
    showToast("Completed work saved in permanent history.");
    await loadEmployees(true);
  }catch(error){if(token===state.token)showToast("Completion not confirmed: "+friendlyError(error)+". Refresh before retrying.",true);}
  finally{if(token===state.token){hrPermanentHistoryBusy_=false;await hrPermanentHistoryLoad_();if(d?.open)hrWorkRender_();}}
}
function hrWorkExport_(){
  const d=document.getElementById("hrWorkDialog");if(!state.token||!d?.open||refs.dashboardView.hidden||!hrWorkRows_.length)return;
  const rows=[["Employee","Employee code","Designation","Subject","Status","Priority","Due date","Completed on","Completed by","Source"],...hrWorkRows_.map(row=>{const labels=hrWorkLabels_(row);return [row.name,row.code,row.designation,row.subject,labels.status,labels.priority,row.due||"",row.completedOn||"",row.completedBy||"",row.permanent?"Permanent register":"Employee master"];})];
  downloadBlob(new Blob(["\ufeff"+rows.map(row=>row.map(hrAdminCsvSafe_).join(",")).join("\r\n")],{type:"text/csv;charset=utf-8"}),"HR_Work_History_"+isoToday()+".csv");
}


/* Optional, administrator-controlled sanctioned posts. No local persistence. */
let hrSanctionRecords_=new Map(),hrSanctionLoaded_=false,hrSanctionBusy_=false,hrSanctionGeneration_=0;
function hrSanctionKey_(group,designation){return JSON.stringify([String(group).trim().toLowerCase(),String(designation).trim().toLowerCase()]);}
function hrSanctionEnabled_(){return Boolean(state.token&&state.role==="admin"&&state.sanctionedModuleAvailable&&state.sanctionedModuleEnabled);}
function hrSanctionReset_(){hrSanctionGeneration_++;hrSanctionRecords_.clear();hrSanctionLoaded_=false;hrSanctionBusy_=false;state.sanctionedModuleAvailable=false;state.sanctionedModuleEnabled=false;const f=document.querySelector("[data-sanction-form]");if(f){f.reset();f.hidden=true;}}
function hrSanctionVisibility_(){
  const enabled=hrSanctionEnabled_(),available=Boolean(state.token&&state.role==="admin"&&state.sanctionedModuleAvailable);
  const option=document.querySelector('#reportType option[value="admin-vacancy"]');if(option){option.hidden=!enabled;option.disabled=!enabled;if(!enabled&&refs.reportType.value==="admin-vacancy"){refs.reportType.value="admin-strength";hrReportInvalidate_();}}
  const setting=document.getElementById("hrSanctionSetting");if(setting){setting.querySelector("input").checked=enabled;setting.querySelector("input").disabled=!available||hrSanctionBusy_||!hrAdminReady_.sanction;setting.querySelector("button").disabled=!available||hrSanctionBusy_||!hrAdminReady_.sanction;setting.querySelector("[data-sanction-setting-status]").textContent=available?(enabled?"Enabled":"Disabled — saved data retained"):"Requires unified backend v1.6.10.";}
  const tab=document.querySelector('[data-service-mode="strength"]');if(tab)tab.textContent=enabled?"Strength & vacancy":"Working strength";
}
function hrSanctionAccept_(result){
  if(!Array.isArray(result.records))throw Error("Invalid sanctioned-strength response.");
  hrSanctionRecords_=new Map(result.records.map(record=>[hrSanctionKey_(record.group,record.designation),record]));hrSanctionLoaded_=true;hrReportInvalidate_();
}
async function hrSanctionSettingLoad_(){
  const token=state.token;
  try{const r=await apiRequest("getSanctionedModule",{});if(token!==state.token)return;state.sanctionedModuleEnabled=r.enabled===true;if(!hrSanctionEnabled_()){hrSanctionRecords_.clear();hrSanctionLoaded_=false;}hrSanctionVisibility_();}
  catch(error){if(token===state.token)showToast(friendlyError(error),true);}
}
async function hrSanctionSet_(){
  const setting=document.getElementById("hrSanctionSetting"),token=state.token;if(!token||state.role!=="admin"||!state.sanctionedModuleAvailable||hrSanctionBusy_||!hrAdminReady_.sanction||hrAdminBusy_)return;
  const enabled=setting.querySelector("input").checked;if(!confirm(enabled?"Enable sanctioned-strength management for this HR installation?":"Disable sanctioned-strength management? Saved figures and revisions will be retained.")){hrSanctionVisibility_();return;}
  hrSanctionBusy_=true;hrAdminControls_();
  try{const r=await apiRequest("setSanctionedModule",{enabled});if(token!==state.token)return;if(typeof r?.enabled!=="boolean")throw Error("Server did not confirm module setting.");state.sanctionedModuleEnabled=r.enabled;hrSanctionRecords_.clear();hrSanctionLoaded_=false;hrReportInvalidate_();showToast(r.enabled?"Sanctioned-strength module enabled.":"Module disabled; saved records retained.");}
  catch(error){if(token===state.token){hrAdminReady_.sanction=false;if(!hrAdminFailures_.includes("sanction"))hrAdminFailures_.push("sanction");showToast("Setting not confirmed. Refresh before retrying. "+friendlyError(error),true);}}
  finally{if(token===state.token){hrSanctionBusy_=false;hrAdminControls_();}}
}
async function hrSanctionLoad_(){
  if(!hrSanctionEnabled_()||hrSanctionBusy_)return;
  const token=state.token,generation=++hrSanctionGeneration_;hrSanctionBusy_=true;
  hrSanctionRecords_.clear();hrSanctionLoaded_=false;hrReportInvalidate_();hrRegisterRender_();
  try{const r=await apiRequest("getSanctionedStrength",{});if(token===state.token&&generation===hrSanctionGeneration_&&hrSanctionEnabled_()){hrSanctionAccept_(r);hrRegisterRender_();}}
  catch(error){if(token===state.token){if(error.code==="MODULE_DISABLED"){state.sanctionedModuleEnabled=false;hrSanctionRecords_.clear();hrSanctionLoaded_=false;hrSanctionVisibility_();}showToast(friendlyError(error),true);hrRegisterRender_();}}
  finally{if(token===state.token&&generation===hrSanctionGeneration_){hrSanctionBusy_=false;hrRegisterRender_();}}
}
function hrSanctionEdit_(row){
  if(!hrSanctionEnabled_()||!hrSanctionLoaded_||hrSanctionBusy_)return;
  const f=document.querySelector("[data-sanction-form]"),record=row?hrSanctionRecords_.get(hrSanctionKey_(row.cells[0],row.cells[1])):null;
  f.reset();f.elements.group.value=row?.cells[0]||"";f.elements.designation.value=row?.cells[1]||"";f.elements.group.readOnly=Boolean(row);f.elements.designation.readOnly=Boolean(row);f.elements.sanctioned.value=record?.sanctioned??"";f.elements.reference.value=record?.reference||"";f.elements.effective.value=record?.effective||isoToday();f.dataset.revision=record?.revision||"";f.hidden=false;f.elements.sanctioned.focus();
}
async function hrSanctionSave_(event){
  event.preventDefault();const f=event.currentTarget,token=state.token;if(!hrSanctionEnabled_()||!hrSanctionLoaded_||hrSanctionBusy_||!f.reportValidity())return;
  const group=f.elements.group.value.trim(),designation=f.elements.designation.value.trim(),sanctioned=Number(f.elements.sanctioned.value),reference=f.elements.reference.value.trim(),effective=f.elements.effective.value,revision=f.dataset.revision||"";
  if(!group||!designation||!reference||f.elements.sanctioned.value===""||!Number.isInteger(sanctioned)||sanctioned<0||!hrProfileDate_(effective)){showToast("Enter valid sanctioned figures and order reference.",true);return;}
  hrSanctionBusy_=true;const button=f.querySelector('[type="submit"]');button.disabled=true;
  try{const r=await apiRequest("saveSanctionedStrength",{group,designation,sanctioned,reference,effective,revision});if(token!==state.token)return;hrSanctionAccept_(r);f.hidden=true;hrRegisterRender_();showToast("Sanctioned-strength revision saved.");}
  catch(error){if(token===state.token)showToast(friendlyError(error),true);}
  finally{if(token===state.token){hrSanctionBusy_=false;button.disabled=false;}}
}
function hrSanctionInit_(){
  const setting=document.getElementById("hrSanctionSetting"),d=document.getElementById("hrServiceDialog"),form=d?.querySelector("[data-sanction-form]");if(!setting||!d||!form)return;
  setting.querySelector("button").addEventListener("click",hrSanctionSet_);
  d.querySelector("[data-sanction-refresh]").addEventListener("click",hrSanctionLoad_);
  d.querySelector("[data-sanction-add]").addEventListener("click",()=>hrSanctionEdit_(null));
  form.addEventListener("submit",hrSanctionSave_);
  form.querySelector("[data-sanction-cancel]").addEventListener("click",()=>{form.hidden=true;});
  d.addEventListener("click",event=>{const b=event.target.closest("[data-sanction-edit]");if(b)hrSanctionEdit_(hrRegisterRows_[Number(b.dataset.sanctionEdit)]);});
  d.addEventListener("close",()=>{form.reset();form.hidden=true;});
  hrSanctionVisibility_();
}
document.addEventListener("DOMContentLoaded",hrSanctionInit_);


/* Independently opt-in MACP/APAR registers; recorded targets only, no eligibility inference. */
let hrReviewSettings_={macp:false,apar:false},hrReviewRecords_={macp:null,apar:null},hrReviewBusy_=false,hrReviewGeneration_=0;
const hrReviewStatuses_={macp:["Not reviewed","Under review","Action required","Processed","Granted","Not applicable"],apar:["Not initiated","Awaiting reporting","Awaiting review","Awaiting acceptance","Completed","Not applicable"]};
function hrReviewEnabled_(kind){return Boolean(state.token&&state.role==="admin"&&state.personnelReviewAvailable&&hrReviewSettings_[kind]===true);}
function hrReviewApplySettings_(settings){
  for(const kind of ["macp","apar"]){hrReviewSettings_[kind]=settings[kind]===true;if(!hrReviewSettings_[kind])hrReviewRecords_[kind]=null;}
  hrReviewVisibility_();
}
function hrReviewVisibility_(){
  for(const kind of ["macp","apar"]){
    const tab=document.querySelector('[data-service-mode="'+kind+'"]');if(tab){tab.hidden=!hrReviewEnabled_(kind);tab.disabled=!hrReviewEnabled_(kind);}
    const setting=document.querySelector('[data-review-setting="'+kind+'"]');if(setting){const available=Boolean(state.token&&state.role==="admin"&&state.personnelReviewAvailable);setting.querySelector("input").checked=hrReviewEnabled_(kind);setting.querySelector("input").disabled=!available||hrReviewBusy_||!hrAdminReady_.review;setting.querySelector("button").disabled=!available||hrReviewBusy_||!hrAdminReady_.review;setting.querySelector("[role=status]").textContent=available?(hrReviewEnabled_(kind)?"Enabled":"Disabled — records retained"):"Requires backend v1.6.11.";}
  }
}
function hrReviewReset_(){hrReviewGeneration_++;hrReviewBusy_=false;state.personnelReviewAvailable=false;hrReviewSettings_={macp:false,apar:false};hrReviewRecords_={macp:null,apar:null};const f=document.querySelector("[data-review-form]");if(f){f.reset();f.elements.code.textContent="";f.hidden=true;}hrReviewVisibility_();}
async function hrReviewSettingsLoad_(){const token=state.token;try{const r=await apiRequest("getPersonnelReviewSettings",{});if(token===state.token)hrReviewApplySettings_(r);}catch(e){if(token===state.token)showToast(friendlyError(e),true);}}
async function hrReviewSet_(kind){
  const el=document.querySelector('[data-review-setting="'+kind+'"]'),token=state.token;
  if(!token||state.role!=="admin"||!state.personnelReviewAvailable||hrReviewBusy_||!hrAdminReady_.review||hrAdminBusy_)return;
  const enabled=el.querySelector("input").checked;if(!confirm((enabled?"Enable ":"Disable ")+kind.toUpperCase()+" monitoring? Existing records will be retained.")){hrReviewVisibility_();return;}
  hrReviewBusy_=true;hrAdminControls_();
  try{const r=await apiRequest("setPersonnelReviewModule",{kind,enabled});if(token===state.token){if(typeof r?.macp!=="boolean"||typeof r?.apar!=="boolean")throw Error("Server did not confirm module settings.");hrReviewApplySettings_(r);showToast(kind.toUpperCase()+" module "+(r[kind]?"enabled.":"disabled; records retained."));}}
  catch(e){if(token===state.token){hrAdminReady_.review=false;if(!hrAdminFailures_.includes("review"))hrAdminFailures_.push("review");showToast("Setting not confirmed. Refresh before retrying. "+friendlyError(e),true);}}
  finally{if(token===state.token){hrReviewBusy_=false;hrAdminControls_();}}
}
async function hrReviewLoad_(kind){
  if(!hrReviewEnabled_(kind)||hrReviewBusy_)return;const token=state.token,generation=++hrReviewGeneration_;hrReviewBusy_=true;
  hrReviewRecords_[kind]=null;hrRegisterRender_();
  try{const r=await apiRequest("getPersonnelReviewRecords",{kind});if(token===state.token&&generation===hrReviewGeneration_&&hrReviewEnabled_(kind)){if(!Array.isArray(r.records))throw Error("Invalid register response.");hrReviewRecords_[kind]=r.records;}}
  catch(e){if(token===state.token){if(e.code==="MODULE_DISABLED"){hrReviewSettings_[kind]=false;hrReviewRecords_[kind]=null;hrReviewVisibility_();}showToast(friendlyError(e),true);}}
  finally{if(token===state.token&&generation===hrReviewGeneration_){hrReviewBusy_=false;hrRegisterRender_();}}
}
function hrReviewRender_(d,kind){
  const records=hrReviewRecords_[kind],loaded=Array.isArray(records),search=d.querySelector("[data-service-search]").value.trim().toLowerCase(),filter=d.querySelector("[data-review-filter]").value,today=isoToday();
  const closed=r=>["Granted","Completed","Not applicable"].includes(r.status);
  const past=r=>Boolean(r.target&&r.target<today&&!closed(r));
  d.querySelector("[data-service-status]").textContent=(loaded?"Latest recorded revisions. ":"Register not loaded. Use Refresh. ")+"Target dates are manually recorded; no MACP eligibility or APAR statutory deadline is inferred.";
  d.querySelector("[data-service-horizon-wrap]").hidden=true;d.querySelector("[data-service-fields]").hidden=true;d.querySelector("[data-sanction-tools]").hidden=true;d.querySelector("[data-sanction-form]").hidden=true;d.querySelector("[data-service-clear-sanction]").hidden=true;
  d.querySelector("[data-review-add]").disabled=!loaded||hrReviewBusy_;
  d.querySelector("[data-review-refresh]").disabled=hrReviewBusy_;
  hrRegisterHeaders_=["Employee","Code","Designation",kind==="macp"?"MACP stage":"Reporting year","Recorded status","Target date","Target check","Order / reference","Remarks","Updated at IST","Updated by"];
  hrRegisterRows_=(records||[]).filter(r=>(filter==="all"||filter==="past"&&past(r)||filter==="open"&&!closed(r)||filter==="closed"&&closed(r))&&(!search||Object.values(r).join(" ").toLowerCase().includes(search))).sort((a,b)=>Number(past(b))-Number(past(a))||String(a.target||"9999").localeCompare(String(b.target||"9999"))||a.name.localeCompare(b.name)).map(r=>({review:r,cells:[r.name,r.code,r.designation,r.period,r.status,r.target||"",past(r)?"Past recorded target":closed(r)?"Closed / not applicable":r.target?"Open target":"No target",r.reference,r.remarks,r.recordedAt,r.recordedBy]}));
  d.querySelector("[data-service-summary]").textContent=loaded?hrRegisterRows_.length+" matching / "+records.length+" records · "+records.filter(past).length+" past recorded targets":"Register not loaded";
  d.querySelector("[data-service-results]").innerHTML=hrRegisterRows_.length?'<table><thead><tr><th>Sl No.</th>'+hrRegisterHeaders_.map(h=>'<th>'+escapeHtml(h)+'</th>').join("")+'<th>Action</th></tr></thead><tbody>'+hrRegisterRows_.map((r,i)=>'<tr><td>'+(i+1)+'</td>'+r.cells.map(v=>'<td>'+escapeHtml(v||"—")+'</td>').join("")+'<td><button type="button" data-review-edit="'+i+'">Update</button></td></tr>').join("")+'</tbody></table>':'<p class="hr-service-empty">'+(loaded?"No matching recorded cases. Add a record to begin.":"Refresh to load the register.")+'</p>';
  d.querySelector("[data-service-export]").disabled=!loaded||!hrRegisterRows_.length;
  const xlsx=d.querySelector("[data-service-xlsx]");if(xlsx)xlsx.disabled=!loaded||!hrRegisterRows_.length;
  d.querySelectorAll("[data-service-mode]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.serviceMode===kind)));
}
function hrReviewEdit_(record){
  const kind=hrRegisterMode_;if(!hrReviewEnabled_(kind)||!Array.isArray(hrReviewRecords_[kind])||hrReviewBusy_)return;
  const f=document.querySelector("[data-review-form]");f.reset();f.dataset.kind=kind;f.dataset.revision=record?.revision||"";
  f.elements.code.innerHTML='<option value="">Choose employee</option>'+state.employees.filter(e=>e["Employee Code"]).map(e=>'<option value="'+escapeAttribute(e["Employee Code"])+'">'+escapeHtml(e["Employee Name"]+" · "+e["Employee Code"])+'</option>').join("");
  f.elements.code.disabled=Boolean(record);
  if(record&&!Array.from(f.elements.code.options).some(o=>o.value===record.code))f.elements.code.add(new Option(record.name+" · "+record.code,record.code));
  f.elements.code.value=record?.code||"";
  f.querySelector("[data-review-period-label]").textContent=kind==="macp"?"MACP stage (1, 2 or 3)":"Reporting year (YYYY-YYYY)";
  f.elements.period.pattern=kind==="macp"?"[123]":"[0-9]{4}-[0-9]{4}";f.elements.period.placeholder=kind==="macp"?"1":"2026-2027";f.elements.period.value=record?.period||"";f.elements.period.readOnly=Boolean(record);
  f.elements.status.replaceChildren(...hrReviewStatuses_[kind].map(s=>new Option(s,s)));f.elements.status.value=record?.status||hrReviewStatuses_[kind][0];
  f.elements.target.value=record?.target||"";f.elements.reference.value=record?.reference||"";f.elements.remarks.value=record?.remarks||"";f.hidden=false;f.elements.status.focus();
}
async function hrReviewSave_(event){
  event.preventDefault();const f=event.currentTarget,kind=f.dataset.kind,token=state.token;if(!hrReviewEnabled_(kind)||hrReviewBusy_||!f.reportValidity())return;
  const data={kind,revision:f.dataset.revision||"",code:f.elements.code.value,period:f.elements.period.value.trim(),status:f.elements.status.value,target:f.elements.target.value,reference:f.elements.reference.value.trim(),remarks:f.elements.remarks.value.trim()};
  hrReviewBusy_=true;const b=f.querySelector('[type="submit"]');b.disabled=true;
  try{const r=await apiRequest("savePersonnelReviewRecord",data);if(token!==state.token)return;if(!Array.isArray(r.records))throw Error("Invalid register response.");hrReviewRecords_[kind]=r.records;f.hidden=true;showToast(kind.toUpperCase()+" revision saved.");}
  catch(e){if(token===state.token)showToast(friendlyError(e),true);}
  finally{if(token===state.token){hrReviewBusy_=false;b.disabled=false;hrRegisterRender_();}}
}
function hrReviewInit_(){
  const d=document.getElementById("hrServiceDialog"),f=d?.querySelector("[data-review-form]");if(!d||!f)return;
  for(const kind of ["macp","apar"])document.querySelector('[data-review-setting="'+kind+'"] button')?.addEventListener("click",()=>hrReviewSet_(kind));
  d.querySelector("[data-review-refresh]").addEventListener("click",()=>hrReviewLoad_(hrRegisterMode_));
  d.querySelector("[data-review-add]").addEventListener("click",()=>hrReviewEdit_(null));
  d.querySelector("[data-review-filter]").addEventListener("change",hrRegisterRender_);
  f.addEventListener("submit",hrReviewSave_);f.querySelector("[data-review-cancel]").addEventListener("click",()=>{f.hidden=true;});
  d.addEventListener("click",e=>{const b=e.target.closest("[data-review-edit]");if(b)hrReviewEdit_(hrRegisterRows_[Number(b.dataset.reviewEdit)]?.review);});
  d.addEventListener("close",()=>{f.reset();f.elements.code.textContent="";f.hidden=true;});
  hrReviewVisibility_();
}
document.addEventListener("DOMContentLoaded",hrReviewInit_);


/* Browser-only Excel exports. Export the same authorized, loaded data the user sees. */
function hrXlsxNumeric_(headers){
  const names=new Set(["sl no.","sl no","serial number","age","present (local)","present (other office)","exited","status unclear","sanctioned local posts","difference (sanctioned − local)","days remaining"]);
  return headers.flatMap((label,index)=>names.has(String(label).trim().toLowerCase())?[index]:[]);
}
function hrXlsxDownload_(spec){
  if(!state.token||refs.dashboardView.hidden)return;
  if(!spec.rows.length||!spec.headers.length){showToast("No matching saved records to export.",true);return;}
  try{
    if(!globalThis.HrXlsx)throw Error("Excel export could not load. Refresh the dashboard.");
    const stamp=new Intl.DateTimeFormat("en-IN",{dateStyle:"medium",timeStyle:"medium",timeZone:"Asia/Kolkata"}).format(new Date())+" IST";
    const blob=HrXlsx.makeWorkbook({...spec,generated:stamp,numericColumns:spec.numericColumns||hrXlsxNumeric_(spec.headers)});
    downloadBlob(blob,spec.filename+"_"+isoToday()+".xlsx");
    showToast("Excel workbook exported · "+spec.rows.length+" record(s).");
  }catch(error){showToast("Excel export failed: "+friendlyError(error),true);}
}
function hrDirectoryXlsx_(){
  if(!state.token||refs.dashboardView.hidden)return;
  if(state.inlineEditCode||state.headerLabelsDirty){showToast("Save or cancel current edits before exporting.",true);return;}
  if(!state.attentionEmployeeLoadedAt){showToast("Refresh employee data first.",true);return;}
  const columns=visibleTableColumns();
  const rows=state.filtered.map((employee,i)=>columns.map(key=>key==="Sl No."?i+1:key==="Strength Status"?strengthStatus(employee):key==="Post Sensitivity"?sensitivityStatus(employee):["DoB","DoR","DoJ Govt","DoJ in Current Office","Relieving Date"].includes(key)?formatDate(String(employee[key]??"")):String(employee[key]??"")));
  const filters=["globalSearch","groupFilter","categoryFilter","statusFilter","sensitivityFilter"].map(id=>document.getElementById(id)?.value||"").filter(Boolean).join(" · ");
  hrXlsxDownload_({headers:columns.map(columnLabel),rows,numericColumns:columns.flatMap((key,i)=>["Sl No.","AGE"].includes(key)?[i]:[]),title:"Employee directory",basis:"Current filtered records in displayed order; visible columns only. Saved employee data.",filters:filters||"Current directory selection",filename:"ADG_HR_Employees"});
}
function hrReportXlsx_(){
  if(!state.token||refs.dashboardView.hidden||!refs.reportDialog.open)return;
  if(!hrReportIsCurrent_()){hrReportInvalidate_();showToast("Generate the report again before exporting.",true);return;}
  if(state.reportType==="admin-vacancy"&&(!hrSanctionEnabled_()||!hrSanctionLoaded_))return;
  const columns=state.reportColumns,rows=state.reportRows.map((row,i)=>columns.map(column=>column.get(row,i)));
  hrXlsxDownload_({headers:columns.map(column=>column.label),rows,title:state.reportTitle,basis:state.reportCriteria,filters:"Current report and selected print columns",filename:"ADG_HR_Report_"+String(state.reportType||"report").replace(/[^a-z0-9]+/gi,"_")});
}
function hrServiceXlsx_(){
  const d=document.getElementById("hrServiceDialog"),kind=hrRegisterMode_;
  if(!state.token||!d?.open||refs.dashboardView.hidden||d.querySelector("[data-service-xlsx]").disabled)return;
  if(kind==="posting-history"&&(!hrPostingEnabled_()||!hrPostingLoaded_||hrPostingBusy_))return;
  if(["macp","apar"].includes(kind)&&(!hrReviewEnabled_(kind)||!Array.isArray(hrReviewRecords_[kind])))return;
  if(kind==="strength"&&hrSanctionEnabled_()&&!hrSanctionLoaded_){showToast("Load the sanctioned register first.",true);return;}
  hrXlsxDownload_({headers:["Sl No.",...hrRegisterHeaders_],rows:hrRegisterRows_.map((row,i)=>[i+1,...row.cells]),title:"Service register — "+kind,basis:d.querySelector("[data-service-status]").textContent,filters:d.querySelector("[data-service-search]").value||"Current register selection",filename:"ADG_HR_Register_"+kind});
}
function hrWorkXlsx_(){
  const d=document.getElementById("hrWorkDialog");if(!state.token||!d?.open||refs.dashboardView.hidden)return;
  const rows=hrWorkRows_.map((row,i)=>{const labels=hrWorkLabels_(row);return [i+1,row.name,row.code,row.designation,row.subject,labels.status,labels.priority,row.due||"",row.completedOn||"",row.completedBy||"",row.permanent?"Permanent register":"Employee master"];});
  const filters=["[data-work-search]","[data-work-filter]","[data-work-priority-filter]","[data-work-from]","[data-work-to]"].map(s=>d.querySelector(s)?.value||"").filter(Boolean).join(" · ");
  hrXlsxDownload_({headers:["Sl No.","Employee","Employee code","Designation","Subject","Status","Priority","Due date","Completed on","Completed by","Source"],rows,title:"Pending work & completed history",basis:d.querySelector("[data-work-status]").textContent,filters,filename:"ADG_HR_Work_History"});
}
function hrXlsxInit_(){
  for(const [selector,handler] of [["#hrDirectoryXlsx",hrDirectoryXlsx_],["#hrReportXlsx",hrReportXlsx_],["[data-service-xlsx]",hrServiceXlsx_],["[data-work-xlsx]",hrWorkXlsx_]])document.querySelector(selector)?.addEventListener("click",handler);
}
document.addEventListener("DOMContentLoaded",hrXlsxInit_);


/* Configurable administrative registers. Definitions are immutable schemas;
   activation and record changes create private, backend-controlled revisions. */
let hrCustomDefinitions_=[],hrCustomCurrent_=null,hrCustomRecords_=[],hrCustomVisibleRows_=[],hrCustomBusy_=false,hrCustomGeneration_=0,hrCustomLoaded_=false,hrCustomHistoryRows_=[];
function hrCustomAvailable_(){return Boolean(state.token&&state.role==="admin"&&state.customRegistersAvailable===true&&!refs.dashboardView.hidden);}
function hrCustomVisibility_(){
  const available=hrCustomAvailable_();
  const b=document.getElementById("hrCustomButton"),a=document.getElementById("hrCustomSettingsButton"),s=document.getElementById("hrCustomSettingsStatus");
  if(b)b.hidden=!available;if(a)a.disabled=!available;if(s)s.textContent=available?"Create inactive registers, then activate only those needed.":"Requires unified backend v1.6.12.";
}
function hrCustomReset_(){
  hrCustomGeneration_++;state.customRegistersAvailable=false;hrCustomDefinitions_=[];hrCustomCurrent_=null;hrCustomRecords_=[];hrCustomVisibleRows_=[];hrCustomHistoryRows_=[];hrCustomBusy_=false;hrCustomLoaded_=false;
  const d=document.getElementById("hrCustomDialog");if(d){if(d.open)d.close();for(const s of ["[data-custom-definitions]","[data-custom-results]","[data-custom-history]","[data-custom-record-fields]","[data-custom-field-builder]"])d.querySelector(s).textContent="";d.querySelector("[data-custom-create-form]").reset();d.querySelector("[data-custom-record-form]").reset();d.querySelector("[data-custom-search]").value="";d.querySelector("[data-custom-filter]").value="all";d.querySelector("[data-custom-status]").textContent="";}
  hrCustomVisibility_();
}
function hrCustomDialog_(){return document.getElementById("hrCustomDialog");}
function hrCustomStatus_(message){const d=hrCustomDialog_();if(d?.open)d.querySelector("[data-custom-status]").textContent=message;}
function hrCustomAcceptDefs_(r){if(!Array.isArray(r.registers))throw Error("Invalid register definition response.");hrCustomDefinitions_=r.registers;}
function hrCustomHome_(){
  const d=hrCustomDialog_();if(!d?.open||!hrCustomAvailable_())return;
  hrCustomCurrent_=null;hrCustomRecords_=[];hrCustomVisibleRows_=[];hrCustomHistoryRows_=[];hrCustomLoaded_=false;
  d.querySelector("[data-custom-register-view]").hidden=true;d.querySelector("[data-custom-create-form]").hidden=true;d.querySelector("[data-custom-record-form]").hidden=true;d.querySelector("[data-custom-history]").textContent="";d.querySelector("[data-custom-record-fields]").textContent="";
  d.querySelector("[data-custom-home]").hidden=false;
  const target=d.querySelector("[data-custom-definitions]");
  target.innerHTML=hrCustomDefinitions_.length?hrCustomDefinitions_.map((r,i)=>'<article class="hr-custom-item"><div><strong>'+escapeHtml(r.name)+'</strong><small>'+escapeHtml((r.active?"Active":"Inactive")+" · "+r.fields.length+" fields"+(r.description?" · "+r.description:""))+'</small></div><div class="hr-custom-actions">'+(r.active?'<button type="button" data-custom-open="'+i+'">Open register</button>':"")+'<button type="button" data-custom-toggle="'+i+'">'+(r.active?"Deactivate":"Activate")+'</button></div></article>').join(""):'<p>No configurable registers have been created.</p>';
  hrCustomStatus_(hrCustomDefinitions_.length+" configured registers · "+hrCustomDefinitions_.filter(r=>r.active).length+" active.");
}
async function hrCustomRequest_(action,data,accept){
  if(!hrCustomAvailable_()||hrCustomBusy_||!hrCustomDialog_()?.open)return;
  const token=state.token,generation=++hrCustomGeneration_,d=hrCustomDialog_();hrCustomBusy_=true;hrAuditDialogBusy_(d,true);
  d.querySelectorAll("button[type=submit]").forEach(b=>b.disabled=true);
  hrCustomStatus_("Processing…");
  try{const r=await apiRequest(action,data);if(token===state.token&&generation===hrCustomGeneration_&&d.open&&hrCustomAvailable_())accept(r);}
  catch(error){if(token===state.token&&generation===hrCustomGeneration_&&d.open){hrCustomStatus_("Operation not confirmed. "+friendlyError(error));showToast(friendlyError(error),true);}}
  finally{if(token===state.token){hrAuditDialogBusy_(d,false);if(generation===hrCustomGeneration_){hrCustomBusy_=false;d.querySelectorAll("button[type=submit]").forEach(b=>b.disabled=false);}}}
}
function hrCustomRefresh_(){return hrCustomRequest_("getCustomRegisters",{},r=>{hrCustomAcceptDefs_(r);hrCustomHome_();});}
function hrCustomFieldBuilder_(label="",type="text",required=false,options=""){
  const box=hrCustomDialog_().querySelector("[data-custom-field-builder]");
  if(box.children.length>=12){showToast("Up to 12 fields per register.",true);return;}
  const row=document.createElement("div");row.className="hr-custom-field";
  row.innerHTML='<label>Field label<input data-field-label maxlength="60" required></label><label>Type<select data-field-type><option value="text">Text / identifier</option><option value="longtext">Long text</option><option value="date">Date</option><option value="number">Number</option><option value="choice">Choice list</option></select></label><label class="hr-custom-required"><input type="checkbox" data-field-required> Required</label><label data-field-options-wrap hidden>Choices (one per line)<textarea data-field-options rows="2" maxlength="1700"></textarea></label><button type="button" class="soft-btn" data-field-remove>Remove</button>';
  row.querySelector("[data-field-label]").value=label;row.querySelector("[data-field-type]").value=type;row.querySelector("[data-field-required]").checked=required;row.querySelector("[data-field-options]").value=options;
  row.querySelector("[data-field-options-wrap]").hidden=type!=="choice";
  box.append(row);
}
function hrCustomCreateForm_(){
  if(hrCustomBusy_||!hrCustomAvailable_())return;
  const f=hrCustomDialog_().querySelector("[data-custom-create-form]");f.reset();f.querySelector("[data-custom-field-builder]").textContent="";hrCustomFieldBuilder_("Subject","text",true);hrCustomFieldBuilder_("Reference","text");hrCustomFieldBuilder_("Target date","date");hrCustomFieldBuilder_("Remarks","longtext");f.hidden=false;
}
function hrCustomCreateSubmit_(e){
  e.preventDefault();const f=e.currentTarget;if(!f.reportValidity()||hrCustomBusy_)return;
  const fields=Array.from(f.querySelectorAll(".hr-custom-field")).map(row=>({label:row.querySelector("[data-field-label]").value.trim(),type:row.querySelector("[data-field-type]").value,required:row.querySelector("[data-field-required]").checked,options:row.querySelector("[data-field-options]").value.split(/\r?\n/).map(v=>v.trim()).filter(Boolean)}));
  if(!fields.length){hrCustomStatus_("Define at least one field.");return;}
  if(!confirm("Create this register with an inactive setting? Field definitions will be fixed after creation to preserve record consistency."))return;
  hrCustomRequest_("createCustomRegister",{name:f.elements.registerName.value.trim(),description:f.elements.description.value.trim(),fields},r=>{hrCustomAcceptDefs_(r);hrCustomHome_();showToast("Register created inactive. Activate it when required.");});
}
function hrCustomOpen_(id){
  return hrCustomRequest_("getCustomRegisterRecords",{id},r=>{
    if(!r.definition?.active||!Array.isArray(r.records))throw Error("Invalid active register response.");
    hrCustomCurrent_=r.definition;hrCustomRecords_=r.records;hrCustomLoaded_=true;hrCustomHistoryRows_=[];
    const d=hrCustomDialog_();d.querySelector("[data-custom-home]").hidden=true;d.querySelector("[data-custom-register-view]").hidden=false;d.querySelector("[data-custom-record-form]").hidden=true;d.querySelector("[data-custom-history]").textContent="";d.querySelector("[data-custom-search]").value="";d.querySelector("[data-custom-filter]").value="all";hrCustomRenderRecords_();
  });
}
function hrCustomRenderRecords_(){
  const d=hrCustomDialog_(),def=hrCustomCurrent_;if(!d?.open||!def?.active||!hrCustomAvailable_()||!hrCustomLoaded_)return;
  const query=d.querySelector("[data-custom-search]").value.trim().toLowerCase(),filter=d.querySelector("[data-custom-filter]").value;
  hrCustomVisibleRows_=hrCustomRecords_.filter(r=>(filter==="all"||r.status===filter)&&(!query||[r.status,r.updatedBy,...Object.values(r.values||{})].join(" ").toLowerCase().includes(query))).sort((a,b)=>String(b.updatedAt).localeCompare(String(a.updatedAt)));
  d.querySelector("[data-custom-title]").textContent=def.name;d.querySelector("[data-custom-description]").textContent=def.description||"Administrative register";
  hrCustomStatus_(hrCustomVisibleRows_.length+" matching of "+hrCustomRecords_.length+" records · "+hrCustomRecords_.filter(r=>r.status==="Open").length+" open");
  const table=d.querySelector("[data-custom-results]");
  table.innerHTML=hrCustomVisibleRows_.length?'<table><thead><tr><th>Sl No.</th>'+def.fields.map(f=>'<th>'+escapeHtml(f.label)+'</th>').join("")+'<th>Status</th><th>Updated at IST</th><th>Updated by</th><th>Action</th></tr></thead><tbody>'+hrCustomVisibleRows_.map((r,i)=>'<tr><td>'+(i+1)+'</td>'+def.fields.map(f=>'<td>'+escapeHtml(r.values?.[f.key]??"")+'</td>').join("")+'<td>'+escapeHtml(r.status)+'</td><td>'+escapeHtml(r.updatedAt)+'</td><td>'+escapeHtml(r.updatedBy)+'</td><td><button type="button" data-custom-edit="'+i+'">Edit</button> <button type="button" data-custom-revisions="'+i+'">History</button></td></tr>').join("")+'</tbody></table>':'<p>No matching records.</p>';
  d.querySelector("[data-custom-xlsx]").disabled=!hrCustomVisibleRows_.length;
}
function hrCustomEdit_(record){
  if(!hrCustomAvailable_()||!hrCustomCurrent_?.active||hrCustomBusy_)return;
  const f=hrCustomDialog_().querySelector("[data-custom-record-form]"),target=f.querySelector("[data-custom-record-fields]");f.reset();target.textContent="";f.dataset.recordId=record?.id||"";f.dataset.revision=record?.revision||"";
  for(const field of hrCustomCurrent_.fields){
    const label=document.createElement("label"),span=document.createElement("span");span.textContent=field.label+(field.required?" *":"");label.append(span);
    let input;
    if(field.type==="choice"){input=document.createElement("select");input.add(new Option("Choose…",""));for(const v of field.options)input.add(new Option(v,v));}
    else if(field.type==="longtext"){input=document.createElement("textarea");input.rows=3;input.maxLength=2000;}
    else{input=document.createElement("input");input.type=field.type==="date"?"date":field.type==="number"?"number":"text";if(field.type==="number"){input.step="any";input.min="-1000000000000";input.max="1000000000000";}else if(field.type==="text")input.maxLength=500;}
    input.name=field.key;input.required=field.required;input.value=record?.values?.[field.key]??"";label.append(input);target.append(label);
  }
  f.elements.recordStatus.value=record?.status||"Open";f.hidden=false;target.querySelector("input,select,textarea")?.focus();
}
function hrCustomRecordSubmit_(e){
  e.preventDefault();const f=e.currentTarget,def=hrCustomCurrent_;if(!def?.active||!f.reportValidity()||hrCustomBusy_)return;
  const values=Object.fromEntries(def.fields.map(field=>[field.key,f.elements[field.key].value]));
  hrCustomRequest_("saveCustomRegisterRecord",{id:def.id,definitionRevision:def.revision,recordId:f.dataset.recordId||"",revision:f.dataset.revision||"",status:f.elements.recordStatus.value,values},r=>{if(!r.definition?.active||!Array.isArray(r.records))throw Error("Invalid record response.");hrCustomCurrent_=r.definition;hrCustomRecords_=r.records;f.hidden=true;hrCustomDialog_().querySelector("[data-custom-history]").textContent="";hrCustomHistoryRows_=[];hrCustomRenderRecords_();showToast("Record revision saved.");});
}
function hrCustomHistory_(record){
  if(!record||!hrCustomCurrent_?.active)return;
  hrCustomRequest_("getCustomRegisterHistory",{id:hrCustomCurrent_.id,recordId:record.id},r=>{
    if(!Array.isArray(r.records))throw Error("Invalid history response.");
    hrCustomHistoryRows_=r.records;
    const d=hrCustomDialog_(),target=d.querySelector("[data-custom-history]"),fields=hrCustomCurrent_.fields;
    target.innerHTML='<h3>Record revision history'+(r.truncated?" — latest 200":"")+'</h3><button type="button" data-custom-history-close>Close history</button>'+r.records.map(rev=>'<article class="hr-custom-item"><div><strong>'+escapeHtml(rev.updatedAt+" IST · "+rev.status)+'</strong><small>'+escapeHtml(rev.updatedBy)+'</small><dl>'+fields.map(f=>'<dt>'+escapeHtml(f.label)+'</dt><dd>'+escapeHtml(rev.values?.[f.key]??"")+'</dd>').join("")+'</dl></div></article>').join("");
    hrCustomStatus_("Showing "+r.records.length+" revisions"+(r.truncated?"; older revisions retained in the spreadsheet.":"."));
  });
}
function hrCustomExport_(){
  const def=hrCustomCurrent_;if(!hrCustomAvailable_()||hrCustomBusy_||!def?.active||!hrCustomLoaded_||!hrCustomDialog_().open)return;
  const headers=["Sl No.",...def.fields.map(f=>f.label),"Status","Updated at IST","Updated by"];
  const rows=hrCustomVisibleRows_.map((r,i)=>[i+1,...def.fields.map(f=>r.values?.[f.key]??""),r.status,r.updatedAt,r.updatedBy]);
  hrXlsxDownload_({headers,rows,numericColumns:[0,...def.fields.flatMap((f,i)=>f.type==="number"?[i+1]:[])],title:def.name,basis:"Current saved revisions of active configurable register. Archived records retained.",filters:hrCustomDialog_().querySelector("[data-custom-search]").value+" · "+hrCustomDialog_().querySelector("[data-custom-filter]").value,filename:"HR_Register_"+def.name.replace(/[^a-z0-9]+/gi,"_").slice(0,80)});
}
function hrCustomInit_(){
  const d=hrCustomDialog_();if(!d)return;
  const launch=()=>{if(!hrCustomAvailable_()||hrCustomBusy_)return;if(refs.administrationDialog.open)refs.administrationDialog.close();if(isMobileSidebarWidth())closeMobileSidebar();if(!d.open)d.showModal();hrCustomHome_();hrCustomRefresh_();};
  document.getElementById("hrCustomButton")?.addEventListener("click",launch);document.getElementById("hrCustomSettingsButton")?.addEventListener("click",launch);
  d.querySelector("[data-custom-create-form]").addEventListener("submit",hrCustomCreateSubmit_);
  d.querySelector("[data-custom-record-form]").addEventListener("submit",hrCustomRecordSubmit_);
  d.querySelector("[data-custom-search]").addEventListener("input",hrCustomRenderRecords_);
  d.querySelector("[data-custom-filter]").addEventListener("change",hrCustomRenderRecords_);
  d.addEventListener("change",e=>{if(e.target.matches("[data-field-type]"))e.target.closest(".hr-custom-field").querySelector("[data-field-options-wrap]").hidden=e.target.value!=="choice";});
  d.addEventListener("click",e=>{
    if(!hrCustomAvailable_()||hrCustomBusy_)return;const b=e.target.closest("button");if(!b)return;
    if(b.hasAttribute("data-custom-refresh")){hrCustomRefresh_();return;}
    if(b.hasAttribute("data-custom-new")){hrCustomCreateForm_();return;}
    if(b.hasAttribute("data-custom-add-field")){hrCustomFieldBuilder_();return;}
    if(b.hasAttribute("data-field-remove")){b.closest(".hr-custom-field").remove();return;}
    if(b.hasAttribute("data-custom-cancel-create")){d.querySelector("[data-custom-create-form]").hidden=true;return;}
    if(b.hasAttribute("data-custom-open")){const r=hrCustomDefinitions_[Number(b.dataset.customOpen)];if(r?.active)hrCustomOpen_(r.id);return;}
    if(b.hasAttribute("data-custom-toggle")){const r=hrCustomDefinitions_[Number(b.dataset.customToggle)];if(r&&confirm((r.active?"Deactivate ":"Activate ")+r.name+"? Saved records are retained."))hrCustomRequest_("setCustomRegister",{id:r.id,revision:r.revision,active:!r.active},x=>{hrCustomAcceptDefs_(x);hrCustomHome_();});return;}
    if(b.hasAttribute("data-custom-back")){hrCustomRefresh_();return;}
    if(b.hasAttribute("data-custom-reload")&&hrCustomCurrent_){hrCustomOpen_(hrCustomCurrent_.id);return;}
    if(b.hasAttribute("data-custom-add-record")){hrCustomEdit_(null);return;}
    if(b.hasAttribute("data-custom-edit")){hrCustomEdit_(hrCustomVisibleRows_[Number(b.dataset.customEdit)]);return;}
    if(b.hasAttribute("data-custom-revisions")){hrCustomHistory_(hrCustomVisibleRows_[Number(b.dataset.customRevisions)]);return;}
    if(b.hasAttribute("data-custom-cancel-record")){d.querySelector("[data-custom-record-form]").hidden=true;return;}
    if(b.hasAttribute("data-custom-history-close")){d.querySelector("[data-custom-history]").textContent="";hrCustomHistoryRows_=[];hrCustomRenderRecords_();return;}
    if(b.hasAttribute("data-custom-xlsx"))hrCustomExport_();
  });
  d.addEventListener("close",()=>{hrCustomGeneration_++;hrCustomBusy_=false;hrCustomDefinitions_=[];hrCustomCurrent_=null;hrCustomRecords_=[];hrCustomVisibleRows_=[];hrCustomHistoryRows_=[];hrCustomLoaded_=false;d.querySelector("[data-custom-definitions]").textContent="";d.querySelector("[data-custom-results]").textContent="";d.querySelector("[data-custom-history]").textContent="";d.querySelector("[data-custom-record-fields]").textContent="";d.querySelector("[data-custom-field-builder]").textContent="";d.querySelector("[data-custom-create-form]").reset();d.querySelector("[data-custom-record-form]").reset();d.querySelector("[data-custom-status]").textContent="";d.querySelectorAll("button[type=submit]").forEach(b=>b.disabled=false);});
  hrCustomVisibility_();
}
document.addEventListener("DOMContentLoaded",hrCustomInit_);


/* Refresh effective retirement status at the IST date rollover without writing to Sheets. */
let hrRetirementViewDay_="";
function hrRetirementRefresh_(){
  if(!state.token||!refs.dashboardView||refs.dashboardView.hidden||!state.attentionEmployeeLoadedAt)return;
  const today=hrRetirementToday_();
  if(hrRetirementViewDay_===today)return;
  if(state.inlineEditCode||refs.employeeDialog?.open||refs.inlineWorkDialog?.open)return;
  hrRetirementViewDay_=today;
  rebuildEmployeeSearchIndex();applyFilters();hrReportInvalidate_();hrAlertRender_();hrRegisterRender_();hrWorkRender_();hrReminderRender_();
  if(refs.employeeDetailsDialog?.open){const employee=findEmployee(state.detailEmployeeCode);if(employee)openEmployeeDetails(employee);}
}
document.addEventListener("DOMContentLoaded",()=>{
  window.setInterval(hrRetirementRefresh_,30000);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)hrRetirementRefresh_();});
  window.addEventListener("focus",hrRetirementRefresh_);
});


/* Verified full-workbook snapshots; recovery opens only an independently checked copy. */
let hrBackupCentreRows_=[],hrBackupCentreChecks_=new Map(),hrBackupCentreBusy_=false,hrBackupCentreGeneration_=0,hrBackupCentreMeta_=null;
function hrBackupCentreAvailable_(){return Boolean(state.token&&state.role==="admin"&&state.verifiedBackupAvailable&&!refs.dashboardView.hidden);}
function hrBackupCentreVisibility_(){if(refs.backupButton)refs.backupButton.textContent=hrBackupCentreAvailable_()?"Backup & recovery":"Create backup";}
function hrBackupCentreReset_(){
  hrBackupCentreGeneration_++;hrBackupCentreRows_=[];hrBackupCentreChecks_.clear();hrBackupCentreMeta_=null;hrBackupCentreBusy_=false;state.verifiedBackupAvailable=false;
  const d=document.getElementById("hrBackupCentreDialog");if(d){if(d.open)d.close();d.querySelector("[data-backup-list]").textContent="";d.querySelector("[data-backup-status]").textContent="";d.querySelector("[data-backup-coverage]").textContent="";}
  hrBackupCentreVisibility_();
}
function hrBackupCentreRender_(){
  const d=document.getElementById("hrBackupCentreDialog");if(!d?.open||!hrBackupCentreAvailable_())return;
  const meta=hrBackupCentreMeta_;
  d.querySelector("[data-backup-coverage]").textContent=(meta?.externalFileRegister?"A separately linked File Register is not included. Back it up separately. ":"")+"Includes every existing tab in the main HR workbook, including inactive modules. Selected non-secret configuration settings are captured in a separate manifest. No account passwords, tokens or Script Properties secrets are exported. Maximum 250,000 used cells; latest 30 snapshots indexed. Older files remain in Drive.";
  const target=d.querySelector("[data-backup-list]");
  target.innerHTML=hrBackupCentreRows_.length?hrBackupCentreRows_.map((r,i)=>{
    const check=hrBackupCentreChecks_.get(r.id);
    const result=r.error?r.error:check?(check.verified?"Reverified "+check.checkedAt+" IST":"Verification failed — do not use"):"Recorded as verified at creation; recheck before recovery.";
    const details=r.sheets?.map(sh=>'<li>'+escapeHtml(sh.name)+' — '+Number(sh.rows||0)+' rows × '+Number(sh.columns||0)+' columns'+(sh.hidden?" (hidden)":"")+'</li>').join("")||"";
    return '<article class="hr-custom-item"><div><strong>'+escapeHtml(r.name||"Backup")+'</strong><small>'+escapeHtml([r.createdAt?r.createdAt+" IST":"",r.createdBy,r.sheetCount!=null?r.sheetCount+" tabs":""].filter(Boolean).join(" · "))+'</small><p>'+escapeHtml(result)+'</p>'+(details?'<details><summary>Included sheets</summary><ul>'+details+'</ul></details>':"")+'</div><div class="hr-custom-actions">'+(!r.error?'<button type="button" data-backup-verify="'+i+'">Verify now</button>':"")+(check?.verified&&hrTrustedBackupUrl_(check.fileUrl)?'<button type="button" data-backup-open="'+i+'">Open verified copy</button>':"")+'</div></article>';
  }).join(""):'<p>No verified snapshots are indexed yet.</p>';
  d.querySelectorAll("[data-backup-create],[data-backup-refresh],[data-backup-legacy],[data-backup-verify],[data-backup-open]").forEach(b=>b.disabled=hrBackupCentreBusy_);
}
async function hrBackupCentreRequest_(action,data,accept){
  const d=document.getElementById("hrBackupCentreDialog");if(!d?.open||!hrBackupCentreAvailable_()||hrBackupCentreBusy_)return;
  const token=state.token,generation=++hrBackupCentreGeneration_;hrBackupCentreBusy_=true;hrAuditDialogBusy_(d,true);
  d.querySelector("[data-backup-status]").textContent=action==="createVerifiedBackup"?"Creating and verifying full snapshot…":"Checking backup records…";hrBackupCentreRender_();
  try{const result=await apiRequest(action,data);if(token===state.token&&generation===hrBackupCentreGeneration_&&d.open)accept(result);}
  catch(error){if(token===state.token&&generation===hrBackupCentreGeneration_&&d.open){d.querySelector("[data-backup-status]").textContent="Operation not confirmed: "+friendlyError(error);showToast("Backup operation not confirmed. Refresh the list before retrying.",true);}}
  finally{if(token===state.token){hrAuditDialogBusy_(d,false);if(generation===hrBackupCentreGeneration_){hrBackupCentreBusy_=false;hrBackupCentreRender_();}}}
}
function hrBackupCentreLoad_(){return hrBackupCentreRequest_("getVerifiedBackups",{},r=>{if(!Array.isArray(r.records))throw Error("Invalid backup list.");hrBackupCentreRows_=r.records;hrBackupCentreMeta_=r;hrBackupCentreChecks_.clear();document.querySelector("[data-backup-status]").textContent=r.records.length+" indexed snapshot(s). Reverify before opening a recovery copy.";});}
function hrBackupCentreOpen_(){
  const d=document.getElementById("hrBackupCentreDialog");if(!d||!hrBackupCentreAvailable_()||hrBackupCentreBusy_)return;
  if(!d.open)d.showModal();hrBackupCentreLoad_();
}
function hrBackupCentreInit_(){
  const d=document.getElementById("hrBackupCentreDialog");if(!d)return;
  d.querySelector("[data-backup-refresh]").addEventListener("click",hrBackupCentreLoad_);
  d.querySelector("[data-backup-create]").addEventListener("click",()=>{
    if(!hrBackupCentreAvailable_()||hrBackupCentreBusy_||!confirm("Create a private full snapshot of the main HR spreadsheet in Google Drive? No live data will be changed."))return;
    hrBackupCentreRequest_("createVerifiedBackup",{},r=>{
      if(!r.verified||!r.record?.id)throw Error("Backup verification not confirmed.");
      hrBackupCentreRows_=[r.record,...hrBackupCentreRows_.filter(x=>x.id!==r.record.id)].slice(0,30);
      state.hrBackupAcknowledgedAt=Date.now();d.querySelector("[data-backup-status]").textContent="Full snapshot created; sheet contents and formulas verified.";
      showToast("Verified full workbook snapshot created.");
    });
  });
  d.querySelector("[data-backup-legacy]").addEventListener("click",()=>{if(!hrBackupCentreBusy_&&hrBackupCentreAvailable_()){d.close();createBackup(true);}});
  d.addEventListener("click",event=>{
    if(!hrBackupCentreAvailable_()||hrBackupCentreBusy_)return;
    const verify=event.target.closest("[data-backup-verify]"),open=event.target.closest("[data-backup-open]");
    if(verify){const row=hrBackupCentreRows_[Number(verify.dataset.backupVerify)];if(!row?.id)return;hrBackupCentreChecks_.delete(row.id);hrBackupCentreRequest_("verifyBackupSnapshot",{id:row.id},r=>{hrBackupCentreChecks_.set(row.id,r);d.querySelector("[data-backup-status]").textContent=r.verified?"Snapshot verification passed. You may open the backup copy.":"Snapshot content differs from its manifest. Do not use this copy for recovery.";});}
    if(open){const row=hrBackupCentreRows_[Number(open.dataset.backupOpen)],result=row&&hrBackupCentreChecks_.get(row.id);if(result?.verified&&hrTrustedBackupUrl_(result.fileUrl)&&confirm("Open the verified backup workbook for inspection? This does not restore or replace the live HR spreadsheet. Do not edit the verified snapshot."))window.open(result.fileUrl,"_blank","noopener,noreferrer");}
  });
  d.addEventListener("close",()=>{hrBackupCentreGeneration_++;hrBackupCentreBusy_=false;hrBackupCentreRows_=[];hrBackupCentreChecks_.clear();hrBackupCentreMeta_=null;d.querySelector("[data-backup-list]").textContent="";d.querySelector("[data-backup-status]").textContent="";d.querySelector("[data-backup-coverage]").textContent="";});
  hrBackupCentreVisibility_();
}
document.addEventListener("DOMContentLoaded",hrBackupCentreInit_);


/* A quiet navigation shell: keep everyday actions visible and move
   infrequent admin actions into a disclosure, without changing permissions. */
function hrSimpleNavInit_(){
  const nav=document.getElementById("hrSecondaryNav");
  if(nav){
    nav.addEventListener("click",event=>{
      if(event.target.closest("button.sidebar-nav-item")&&isMobileSidebarWidth())closeMobileSidebar();
    });
    nav.addEventListener("keydown",event=>{
      if(event.key==="Escape"&&nav.open){event.preventDefault();nav.open=false;nav.querySelector("summary")?.focus();}
    });
  }
  // One real password action in Settings; remove only its duplicate floating presentation.
  const password=document.getElementById("changePasswordButton");
  if(password)password.classList.add("hr-password-in-menu");
}
document.addEventListener("DOMContentLoaded",hrSimpleNavInit_);


/* Central administration workspace. Read each existing setting independently;
   never overwrite unrelated settings or submit fields that failed to load. */
let hrAdminReady_={security:false,file:false,viewer:false,sanction:false,review:false,layout:false,posting:false,reminders:false},hrAdminBusy_=false,hrAdminGeneration_=0,hrAdminSectionName_="modules",hrAdminFailures_=[];
function hrAdminAllowed_(){return Boolean(state.token&&state.role==="admin"&&!refs.dashboardView.hidden);}
function hrAdminReset_(){
  hrAdminGeneration_++;hrAdminBusy_=false;hrAdminReady_={security:false,file:false,viewer:false,sanction:false,review:false,layout:false,posting:false,reminders:false};hrAdminFailures_=[];
  const d=document.getElementById("administrationDialog");if(d){d.querySelector("#fileRegisterSpreadsheetUrl").value="";d.querySelector("#viewerFileRegisterEnabled").checked=false;d.querySelector("#securitySettingsError").textContent="";d.querySelector("[data-admin-load-status]").textContent="";}
}
function hrAdminSection_(name){
  if(!["modules","security","storage","layout"].includes(name))return;
  hrAdminSectionName_=name;
  const d=refs.administrationDialog;
  d.querySelectorAll("[data-admin-tab]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.adminTab===name)));
  d.querySelectorAll("[data-admin-panel]").forEach(p=>p.hidden=p.dataset.adminPanel!==name);
  refs.saveSecuritySettingsButton.hidden=name!=="security";
  if(name==="layout")hrLayoutRender_();
}
function hrAdminControls_(){
  const d=refs.administrationDialog;if(!d)return;
  const blocked=!hrAdminAllowed_()||hrAdminBusy_||hrSanctionBusy_||hrReviewBusy_;
  refs.sessionTimeoutMinutes.disabled=blocked||!hrAdminReady_.security;
  refs.saveSecuritySettingsButton.disabled=blocked||!hrAdminReady_.security;
  refs.fileRegisterSpreadsheetUrl.disabled=blocked||!hrAdminReady_.file;
  d.querySelector("[data-admin-save-file]").disabled=blocked||!hrAdminReady_.file;
  d.querySelector("#viewerFileRegisterEnabled").disabled=blocked||!hrAdminReady_.viewer;
  d.querySelector("[data-admin-save-viewer]").disabled=blocked||!hrAdminReady_.viewer;
  d.querySelector("[data-admin-refresh]").disabled=blocked;
  d.querySelectorAll("[data-close-dialog=administrationDialog]").forEach(b=>b.disabled=hrAdminBusy_||hrSanctionBusy_||hrReviewBusy_);
  hrSanctionVisibility_();hrReviewVisibility_();hrCustomVisibility_();
  hrLayoutControls_();
  hrPostingSettingsControls_();hrReminderSettings_();
  if(blocked)for(const el of d.querySelectorAll("#hrSanctionSetting input,#hrSanctionSetting button,[data-review-setting] input,[data-review-setting] button,#hrCustomSettingsButton"))el.disabled=true;
  const stateLabel=(selector,available,enabled)=>{const el=d.querySelector(selector);if(el){el.textContent=available?(enabled?"Enabled":"Disabled"):"Backend update required";el.dataset.state=available?(enabled?"active":"inactive"):"unavailable";}};
  stateLabel("[data-admin-archive]",Boolean(state.workArchiveEnabled),true);
  stateLabel("[data-admin-backup]",Boolean(state.verifiedBackupAvailable),true);
  stateLabel("[data-admin-custom]",Boolean(state.customRegistersAvailable),true);
  const supported=[Boolean(state.sanctionedModuleAvailable),Boolean(state.personnelReviewAvailable),Boolean(state.personnelReviewAvailable),hrPostingAvailable_,hrReminderAvailable_];
  const enabled=[hrSanctionEnabled_(),hrReviewEnabled_("macp"),hrReviewEnabled_("apar"),hrPostingEnabled_(),hrReminderEnabled_()];
  d.querySelector("[data-admin-summary]").textContent=enabled.filter(Boolean).length+" of "+supported.filter(Boolean).length+" supported optional monitoring modules enabled";
  const status=d.querySelector("[data-admin-load-status]");
  status.textContent=hrAdminBusy_?"Reading or saving server settings…":hrAdminFailures_.length?"Some settings could not be confirmed: "+hrAdminFailures_.join(", ")+". Refresh settings to retry.":"Backend "+(state.backendVersion||"not reported")+" · Settings apply to this HR installation.";
  if(!hrAdminReady_.sanction&&state.sanctionedModuleAvailable)d.querySelector("[data-sanction-setting-status]").textContent="Not verified — refresh settings.";
  if(!hrAdminReady_.review&&state.personnelReviewAvailable)d.querySelectorAll("[data-review-setting] [role=status]").forEach(el=>el.textContent="Not verified — refresh settings.");
}
async function hrAdminLoad_(){
  if(!hrAdminAllowed_()||hrAdminBusy_||hrSanctionBusy_||hrReviewBusy_)return;
  const token=state.token,generation=++hrAdminGeneration_;
  hrAdminBusy_=true;hrAdminReady_={security:false,file:false,viewer:false,sanction:false,review:false,layout:false,posting:false,reminders:false};hrAdminFailures_=[];refs.securitySettingsError.textContent="";hrAdminControls_();
  const jobs=[
    ["security","getSecuritySettings",response=>{if(!SESSION_ALLOWED_TIMEOUT_MINUTES.includes(Number(response?.sessionTimeoutMinutes)))throw Error("Invalid timeout response.");applySessionTimeoutResponse(response);armSessionIdleTimer();}],
    ["file","getFileRegisterSettings",response=>{if(typeof response?.spreadsheetId!=="string")throw Error("Invalid spreadsheet setting.");refs.fileRegisterSpreadsheetUrl.value=response.spreadsheetId?"https://docs.google.com/spreadsheets/d/"+response.spreadsheetId+"/edit":"";}],
    ["viewer","getHRModulePermissions",response=>{if(typeof response?.viewerFileRegister!=="boolean")throw Error("Invalid permission response.");document.getElementById("viewerFileRegisterEnabled").checked=response.viewerFileRegister;}]
  ];
  if(state.sanctionedModuleAvailable)jobs.push(["sanction","getSanctionedModule",response=>{if(typeof response?.enabled!=="boolean")throw Error("Invalid module response.");state.sanctionedModuleEnabled=response.enabled;if(!response.enabled){hrSanctionRecords_.clear();hrSanctionLoaded_=false;}hrReportInvalidate_();}]);
  if(state.personnelReviewAvailable)jobs.push(["review","getPersonnelReviewSettings",response=>{if(typeof response?.macp!=="boolean"||typeof response?.apar!=="boolean")throw Error("Invalid review settings.");hrReviewApplySettings_(response);}]);
  if(hrReminderAvailable_)jobs.push(["reminders","getAdminReminderModule",r=>{if(typeof r?.enabled!=="boolean")throw Error("Invalid reminder setting.");hrReminderApply_(r.enabled);}]);
  if(hrPostingAvailable_)jobs.push(["posting","getPostingModule",response=>{if(typeof response?.enabled!=="boolean")throw Error("Invalid posting module response.");hrPostingApply_(response.enabled);}]);
  if(hrLayoutAvailable_)jobs.push(["layout","getWorkspaceLayout",response=>{if(!hrLayoutValid_(response?.layout))throw Error("Invalid workspace layout response.");hrLayoutAccept_(response.layout,true);hrLayoutDraft_=hrLayoutCopy_(hrLayoutOffice_);hrLayoutRender_();}]);
  // Requests are read-only; keep the failure of one module independent of the others.
  await Promise.all(jobs.map(async ([key,action,accept])=>{
    try{const response=await apiRequest(action,{});if(token===state.token&&generation===hrAdminGeneration_&&refs.administrationDialog.open){accept(response);hrAdminReady_[key]=true;}}
    catch(error){if(token===state.token&&generation===hrAdminGeneration_)hrAdminFailures_.push(key);}
  }));
  if(token===state.token&&generation===hrAdminGeneration_){hrAdminBusy_=false;hrAdminControls_();}
}
async function hrAdminSave_(key,action,data,accept){
  if(!hrAdminAllowed_()||!refs.administrationDialog.open||!hrAdminReady_[key]||hrAdminBusy_||hrSanctionBusy_||hrReviewBusy_)return;
  const token=state.token,generation=hrAdminGeneration_;hrAdminBusy_=true;refs.securitySettingsError.textContent="";hrAdminControls_();
  try{const response=await apiRequest(action,data);if(token===state.token&&generation===hrAdminGeneration_&&refs.administrationDialog.open){accept(response);hrAdminFailures_=hrAdminFailures_.filter(k=>k!==key);}}
  catch(error){if(token===state.token&&generation===hrAdminGeneration_){hrAdminReady_[key]=false;if(!hrAdminFailures_.includes(key))hrAdminFailures_.push(key);refs.securitySettingsError.textContent="Save not confirmed. Refresh settings before retrying. "+friendlyError(error);}}
  finally{if(token===state.token&&generation===hrAdminGeneration_){hrAdminBusy_=false;hrAdminControls_();}}
}
function hrAdminInit_(){
  const d=refs.administrationDialog;if(!d)return;
  d.querySelectorAll("[data-admin-tab]").forEach(b=>b.addEventListener("click",()=>hrAdminSection_(b.dataset.adminTab)));
  d.querySelector("[data-admin-refresh]").addEventListener("click",hrAdminLoad_);
  d.querySelector("[data-admin-save-viewer]").addEventListener("click",()=>{
    const enabled=d.querySelector("#viewerFileRegisterEnabled").checked;
    if(!hrAdminReady_.viewer||hrAdminBusy_||!confirm((enabled?"Allow":"Remove")+" view-only access to the File Register?"))return;
    hrAdminSave_("viewer","saveHRModulePermissions",{viewerFileRegister:enabled},response=>{
      const permissions=response?.permissions||response;if(typeof permissions?.viewerFileRegister!=="boolean")throw Error("Permission save not confirmed.");
      d.querySelector("#viewerFileRegisterEnabled").checked=permissions.viewerFileRegister;showToast("File Register access setting saved.");
    });
  });
  d.querySelector("[data-admin-save-file]").addEventListener("click",()=>{
    if(!refs.fileRegisterSpreadsheetUrl.reportValidity()||!hrAdminReady_.file||hrAdminBusy_)return;
    const spreadsheetUrl=refs.fileRegisterSpreadsheetUrl.value.trim();
    if(spreadsheetUrl&&!/^https:\/\/docs\.google\.com\/spreadsheets\/d\/[a-zA-Z0-9_-]+(?:[/?#]|$)/.test(spreadsheetUrl)){refs.securitySettingsError.textContent="Enter a valid Google Sheets link or leave blank.";return;}
    if(!confirm("Change the File Register spreadsheet location? Existing records are not automatically migrated."))return;
    hrAdminSave_("file","saveFileRegisterSettings",{spreadsheetUrl},response=>{
      const settings=response?.settings||response;if(typeof settings?.spreadsheetId!=="string")throw Error("Storage setting not confirmed.");
      refs.fileRegisterSpreadsheetUrl.value=settings.spreadsheetId?"https://docs.google.com/spreadsheets/d/"+settings.spreadsheetId+"/edit":"";showToast("File Register location saved.");
    });
  });
  d.addEventListener("cancel",e=>{if(hrAdminBusy_||hrSanctionBusy_||hrReviewBusy_)e.preventDefault();});
  d.addEventListener("close",()=>{hrLayoutDraft_=null;hrAdminReset_();});
}
document.addEventListener("DOMContentLoaded",hrAdminInit_);


/* Office-wide presentation settings; server authorization remains independent. */
const hrLayoutNav_=[["hrAttentionButton","Attention Centre"],["hrWorkButton","Pending Work"],["workDiaryButton","Work Diary"],["hrServiceButton","Service Registers"],["reportsButton","Reports & Print"],["stickyNotesButton","Target / Reminder"],["fileRegisterButton","File Register"],["fr56Open","FR 56(j) Register"],["hrCustomButton","Custom Registers"],["hrHealthButton","System Health"]];
const hrLayoutCards_=[["total","Total employees"],["present","Present strength"],["present-sensitive","Present · Sensitive"],["present-nonsensitive","Present · Non-sensitive"],["retiring-24","Retiring in 24 months"],...["Present","Present Oth Off","Relieved","Relieved Oth Off","Transferred","Transferred Oth Off","Retired","Retired Oth Off"].map(s=>["strength-"+s,s+" employees"]),...["A","B","C","D"].map(s=>["group-"+s,"Group "+s+" employees"])];
function hrLayoutDefault_(){return {revision:"default",nav:hrLayoutNav_.map(x=>x[0]),pinned:5,cards:["total","present","present-sensitive","present-nonsensitive","retiring-24","group-B"],showAlerts:true,showQuickDiary:true};}
function hrLayoutCopy_(v){return {...v,nav:[...v.nav],cards:[...v.cards]};}
function hrLayoutValid_(v){const list=(a,allowed)=>Array.isArray(a)&&a.every(x=>allowed.includes(x))&&new Set(a).size===a.length;return Boolean(v&&typeof v.revision==="string"&&v.revision.length>0&&v.revision.length<=64&&list(v.nav,hrLayoutNav_.map(x=>x[0]))&&v.nav.length===hrLayoutNav_.length&&Number.isInteger(v.pinned)&&v.pinned>=0&&v.pinned<=6&&list(v.cards,hrLayoutCards_.map(x=>x[0]))&&v.cards.length>=1&&v.cards.length<=6&&typeof v.showAlerts==="boolean"&&typeof v.showQuickDiary==="boolean");}
let hrLayoutOffice_=hrLayoutDefault_(),hrLayoutAvailable_=false,hrLayoutDraft_=null;
function hrLayoutApply_(){
  const primary=document.getElementById("hrPrimaryNav"),secondary=document.querySelector("#hrSecondaryNav .hr-secondary-nav-body"),dashboard=document.getElementById("dashboardView");
  if(!primary||!secondary||!dashboard)return;
  hrLayoutOffice_.nav.forEach((id,index)=>{const item=document.getElementById(id);if(item)(index<hrLayoutOffice_.pinned?primary:secondary).append(item);});
  primary.hidden=hrLayoutOffice_.pinned===0;
  dashboard.dataset.officeAlerts=String(hrLayoutOffice_.showAlerts);
  dashboard.dataset.officeQuickDiary=String(hrLayoutOffice_.showQuickDiary);
}
function hrLayoutAccept_(value,available){
  const next=hrLayoutValid_(value)?hrLayoutCopy_(value):hrLayoutDefault_(),changed=JSON.stringify(next)!==JSON.stringify(hrLayoutOffice_);
  hrLayoutAvailable_=Boolean(available&&state.role==="admin");
  hrLayoutOffice_=next;
  if(changed){state.statCardSelection=readStatCardSelection()||null;hrLayoutApply_();}
}
function hrLayoutSessionReset_(){hrLayoutOffice_=hrLayoutDefault_();hrLayoutAvailable_=false;hrLayoutDraft_=null;state.statCardSelection=null;hrLayoutApply_();}
function hrLayoutControls_(){
  const d=document.querySelector("[data-admin-panel=layout]");if(!d)return;
  const ready=hrAdminAllowed_()&&hrLayoutAvailable_&&hrAdminReady_.layout&&!hrAdminBusy_&&!hrSanctionBusy_&&!hrReviewBusy_;
  d.querySelector("[data-layout-status]").textContent=!hrLayoutAvailable_?"Office-wide layout requires backend v1.6.15.":!hrAdminReady_.layout?"Refresh settings to confirm the current office layout.":"Saved centrally for this HR installation; presentation only. Personal stat-card selections take precedence until reset.";
  d.querySelectorAll("button,input,select").forEach(el=>{el.disabled=!ready||el.dataset.layoutBoundary==="true";});
}
function hrLayoutRender_(){
  const d=document.querySelector("[data-admin-panel=layout]");if(!d)return;
  if(!hrLayoutDraft_)hrLayoutDraft_=hrLayoutCopy_(hrLayoutOffice_);
  const v=hrLayoutDraft_,names=new Map(hrLayoutNav_);
  d.querySelector("[data-layout-pinned]").value=String(v.pinned);
  d.querySelector("[data-layout-alerts]").checked=v.showAlerts;
  d.querySelector("[data-layout-diary]").checked=v.showQuickDiary;
  d.querySelector("[data-layout-nav]").innerHTML=v.nav.map((id,i)=>'<div class="hr-layout-row"><span class="hr-layout-name">'+escapeHtml(names.get(id))+'</span><small>'+ (i<v.pinned?"Pinned":"More")+'</small><button type="button" data-layout-move="'+i+'" data-direction="-1" data-layout-boundary="'+(i===0)+'" aria-label="Move '+escapeAttribute(names.get(id))+' up">↑</button><button type="button" data-layout-move="'+i+'" data-direction="1" data-layout-boundary="'+(i===v.nav.length-1)+'" aria-label="Move '+escapeAttribute(names.get(id))+' down">↓</button></div>').join("");
  d.querySelector("[data-layout-cards]").innerHTML=hrLayoutCards_.map(([id,label])=>'<label><input type="checkbox" data-layout-card="'+escapeAttribute(id)+'"'+(v.cards.includes(id)?" checked":"")+'>'+escapeHtml(label)+'</label>').join("");
  d.querySelector("[data-layout-card-count]").textContent=v.cards.length+" of 6 selected";
  hrLayoutControls_();
}
function hrLayoutInit_(){
  const d=document.querySelector("[data-admin-panel=layout]");if(!d)return;
  hrLayoutApply_();
  d.addEventListener("change",event=>{
    if(!hrLayoutDraft_||!hrAdminReady_.layout||hrAdminBusy_)return;
    const el=event.target,v=hrLayoutDraft_;
    if(el.matches("[data-layout-pinned]"))v.pinned=Number(el.value);
    else if(el.matches("[data-layout-alerts]"))v.showAlerts=el.checked;
    else if(el.matches("[data-layout-diary]"))v.showQuickDiary=el.checked;
    else if(el.matches("[data-layout-card]")){const id=el.dataset.layoutCard;if(el.checked&&v.cards.length<6)v.cards.push(id);else if(!el.checked&&v.cards.length>1)v.cards=v.cards.filter(x=>x!==id);else showToast("Choose between one and six statistics cards.",true);}
    hrLayoutRender_();
  });
  d.addEventListener("click",event=>{
    const b=event.target.closest("button");if(!b||b.disabled||!hrLayoutDraft_||!hrAdminReady_.layout||hrAdminBusy_)return;
    if(b.hasAttribute("data-layout-move")){const i=Number(b.dataset.layoutMove),k=i+Number(b.dataset.direction),a=hrLayoutDraft_.nav;if(i>=0&&k>=0&&i<a.length&&k<a.length)[a[i],a[k]]=[a[k],a[i]];hrLayoutRender_();}
    else if(b.hasAttribute("data-layout-reset")){hrLayoutDraft_={...hrLayoutDefault_(),revision:hrLayoutOffice_.revision};hrLayoutRender_();}
    else if(b.hasAttribute("data-layout-save")){
      const draft=hrLayoutCopy_(hrLayoutDraft_);
      if(!hrLayoutValid_(draft)||!confirm("Save this workspace layout as the office default for all users? Access permissions and existing records will remain unchanged."))return;
      hrAdminSave_("layout","saveWorkspaceLayout",draft,response=>{
        if(!response?.saved||!hrLayoutValid_(response.layout))throw Error("Workspace save not confirmed.");
        hrLayoutAccept_(response.layout,true);hrLayoutDraft_=hrLayoutCopy_(hrLayoutOffice_);updateStats();hrLayoutRender_();showToast("Office workspace layout saved. Other users receive it on next refresh or login.");
      });
    }
  });
}
document.addEventListener("DOMContentLoaded",hrLayoutInit_);


/* A4 administrative service snapshot. Only explicitly selected core fields;
   never copy the profile DOM, contact details, personal remarks or custom fields. */
function hrServicePrintData_(employee,todayIso){
  const today=hrProfileDate_(todayIso),status=strengthStatus(employee,todayIso),recorded=hrRecordedStrength_(employee),present=isPresentStrengthStatus(status);
  const retired=["Retired","Retired Oth Off"].includes(status),joining=hrProfileDate_(employee["DoJ Govt"]),office=hrProfileDate_(employee["DoJ in Current Office"]||employee["DoJ in ADG"]),retirement=hrProfileDate_(employee.DoR),relieving=hrProfileDate_(employee["Relieving Date"]);
  const val=v=>String(v??"").trim()||"Not recorded";
  const date=v=>{const d=hrProfileDate_(v);return d?formatDate(toIsoLocal(d)):String(v??"").trim()?"Invalid date — verify":"Not recorded";};
  const govtEnd=present?today:retired&&retirement&&retirement<=today?retirement:null;
  const officeEnd=present?today:relieving&&relieving<=today?relieving:retired&&retirement&&retirement<=today?retirement:null;
  const rows=[["Employee code",val(employee["Employee Code"])],["Designation",val(employee.Designation)],["Group",val(employee.Grp)],["Effective strength status",status],["Government joining",date(employee["DoJ Govt"])],["Joining date in recorded office",date(employee["DoJ in Current Office"]||employee["DoJ in ADG"])],["Recorded retirement date",date(employee.DoR)],["Actual recorded relieving date",date(employee["Relieving Date"])]];
  const notes=[];
  if(recorded!==status)notes.push("Automatic retirement display: recorded retirement date has passed. Saved strength status remains "+recorded+". Verify the actual relieving date and update the employee master as appropriate.");
  if(!retirement)notes.push("Recorded retirement date is missing or invalid; verify the service record.");
  if(joining&&retirement&&retirement<joining)notes.push("Retirement precedes Government joining; verify recorded dates.");
  if(office&&joining&&office<joining)notes.push("Office joining precedes Government joining; verify recorded dates.");
  if(office&&relieving&&relieving<office)notes.push("Relieving precedes office joining; verify recorded dates.");
  if(office&&today&&office>today)notes.push("Recorded office joining is after the reference date.");
  const metrics=[["Elapsed since Government joining",hrProfileDuration_(hrProfileMonths_(joining,govtEnd))],["Recorded office tenure",hrProfileDuration_(hrProfileMonths_(office,officeEnd))]];
  if(present&&retirement&&today){const days=hrAttentionDays_(employee.DoR,today);metrics.push(["Days to recorded retirement",days===0?"Today":days===null?"Not available":String(days)+" days"]);}
  else metrics.push(["Retirement countdown","Not applicable"]);
  const milestones=[["Government joining",joining],["Recorded office joining",office],["Recorded relieving",relieving],["Recorded retirement",retirement]].filter(x=>x[1]).sort((a,b)=>a[1]-b[1]).map(([label,d])=>[label,formatDate(toIsoLocal(d)),today&&d>today?"Future recorded date":"Recorded date"]);
  return {name:val(employee["Employee Name"]),status,rows,metrics,milestones,notes};
}
function hrServicePrintReset_(){
  document.body.classList.remove("printing-service-profile");
  const area=document.getElementById("hrServicePrintArea");if(area){area.hidden=true;area.textContent="";}
  document.getElementById("hrServicePrintPageStyle")?.remove();
}
function hrServicePrint_(){
  if(!state.token||refs.dashboardView.hidden||!refs.employeeDetailsDialog.open||!state.attentionEmployeeLoadedAt)return;
  if(state.inlineEditCode||refs.employeeDialog?.open){showToast("Save or cancel employee edits before printing.",true);return;}
  const code=String(state.detailEmployeeCode||"");
  const matches=state.employees.filter(e=>String(e["Employee Code"]||"")===code&&code);
  if(matches.length!==1){showToast("Employee record is missing or duplicated. Refresh and verify before printing.",true);return;}
  hrServicePrintReset_();
  const today=hrRetirementToday_(),data=hrServicePrintData_(matches[0],today),area=document.getElementById("hrServicePrintArea");
  if(!area)return;
  const stamp=new Intl.DateTimeFormat("en-IN",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Kolkata"}).format(new Date(state.attentionEmployeeLoadedAt));
  const table=(rows,cls="")=>'<table class="'+cls+'"><tbody>'+rows.map(([label,value])=>'<tr><th scope="row">'+escapeHtml(label)+'</th><td>'+escapeHtml(value)+'</td></tr>').join("")+'</tbody></table>';
  area.innerHTML='<header class="hr-sp-heading"><p>O/o ADG(B), CPWD, Bengaluru</p><h1>Employee service profile</h1><p>Internal administrative reference · As on '+escapeHtml(formatDate(today))+'</p></header>'+
    '<section class="hr-sp-identity"><h2>'+escapeHtml(data.name)+'</h2><p>'+escapeHtml(data.status)+'</p></section>'+
    '<section><h3>01 · Service particulars</h3>'+table(data.rows)+'</section>'+
    '<section><h3>02 · Service duration</h3>'+table(data.metrics)+'<p class="hr-sp-note">Calendar duration based on recorded dates; not qualifying service, pension entitlement or certified service-book verification.</p></section>'+
    '<section><h3>03 · Recorded milestones</h3>'+(data.milestones.length?'<table><thead><tr><th>Milestone</th><th>Date</th><th>Basis</th></tr></thead><tbody>'+data.milestones.map(row=>'<tr>'+row.map(value=>'<td>'+escapeHtml(value)+'</td>').join("")+'</tr>').join("")+'</tbody></table>':'<p class="hr-sp-note">No valid service milestone dates recorded.</p>')+'</section>'+
    (data.notes.length?'<section class="hr-sp-review"><h3>Record verification</h3><ul>'+data.notes.map(note=>'<li>'+escapeHtml(note)+'</li>').join("")+'</ul></section>':'')+
    '<footer class="hr-sp-footer"><p>Source: HR Dashboard employee master · Last loaded '+escapeHtml(stamp)+' IST.</p><p>Not a certified service book extract. Verify with official records before administrative use. Contact details, personal particulars, administrative remarks and custom fields are excluded.</p></footer>';
  const style=document.createElement("style");style.id="hrServicePrintPageStyle";style.textContent="@media print{@page{size:A4 portrait;margin:12mm}@page hrServiceProfile{size:A4 portrait;margin:12mm}}";document.head.appendChild(style);
  document.body.classList.remove("printing-report","printing-diary");document.body.classList.add("printing-service-profile");area.hidden=false;
  try{window.print();}catch(error){hrServicePrintReset_();showToast("Print could not start: "+friendlyError(error),true);}
}
function hrServicePrintInit_(){
  document.getElementById("hrPrintServiceProfile")?.addEventListener("click",hrServicePrint_);
  window.addEventListener("afterprint",hrServicePrintReset_);
  document.getElementById("employeeDetailsDialog")?.addEventListener("close",hrServicePrintReset_);
}
document.addEventListener("DOMContentLoaded",hrServicePrintInit_);


/* Optional, independent posting episodes; no automatic master-record edits. */
let hrPostingAvailable_=false,hrPostingActive_=false,hrPostingLoaded_=false,hrPostingBusy_=false,hrPostingRows_=[],hrPostingGeneration_=0;
function hrPostingEnabled_(){return Boolean(state.token&&state.role==="admin"&&hrPostingAvailable_&&hrPostingActive_&&!refs.dashboardView.hidden);}
function hrPostingApply_(enabled){
  hrPostingActive_=enabled===true;
  if(!hrPostingActive_){hrPostingGeneration_++;hrPostingRows_=[];hrPostingLoaded_=false;hrPostingBusy_=false;}
  const tab=document.querySelector('[data-service-mode="posting-history"]');if(tab){tab.hidden=!hrPostingEnabled_();tab.disabled=!hrPostingEnabled_();}
  if(!hrPostingActive_&&hrRegisterMode_==="posting-history"){hrRegisterMode_="movement";hrRegisterRender_();}
}
function hrPostingReset_(){hrPostingAvailable_=false;hrPostingApply_(false);const d=document.getElementById("hrServiceDialog");if(d){const f=d.querySelector("[data-posting-form]");if(f){f.reset();f.hidden=true;f.elements.code.textContent="";}d.querySelector("[data-posting-history]").textContent="";}}
function hrPostingSettingsControls_(){
  const s=document.getElementById("hrPostingSetting");if(!s)return;
  const ready=hrAdminAllowed_()&&hrPostingAvailable_&&hrAdminReady_.posting&&!hrAdminBusy_&&!hrSanctionBusy_&&!hrReviewBusy_;
  s.querySelector("input").checked=hrPostingEnabled_();s.querySelector("input").disabled=!ready;s.querySelector("button").disabled=!ready;
  s.querySelector("[role=status]").textContent=!hrPostingAvailable_?"Requires backend v1.6.16.":!hrAdminReady_.posting?"Not verified — refresh settings.":hrPostingEnabled_()?"Enabled":"Disabled — saved records retained";
}
function hrPostingState_(r){return r.archived?"Archived":r.relieved?"Relieved":r.joined?"Joined — no relieving recorded":"Joining not recorded";}
function hrPostingTenure_(r,today){
  const start=hrProfileDate_(r.joined),end=hrProfileDate_(r.relieved||today);
  return start&&end?hrProfileDuration_(hrProfileMonths_(start,end)):"Not available";
}
function hrPostingRender_(d){
  if(!hrPostingEnabled_()||!d.open)return;
  const today=hrRetirementToday_(),search=d.querySelector("[data-service-search]").value.trim().toLowerCase(),filter=d.querySelector("[data-posting-filter]").value;
  for(const sel of ["[data-review-tools]","[data-review-form]","[data-sanction-tools]","[data-sanction-form]","[data-service-clear-sanction]","[data-service-fields]","[data-service-horizon-wrap]"])d.querySelector(sel).hidden=true;
  d.querySelector("[data-service-status]").textContent=(hrPostingLoaded_?"Latest loaded posting revisions. ":"Register not loaded; use Refresh. ")+"Historical posting episodes only; does not change the employee master. Open tenure is calendar time to today, not proof of continuous service.";
  hrRegisterHeaders_=["Employee","Employee code","Previous office","Posted office","Station","Designation","Order / reference","Order date","Joined posted office","Relieved from posted office","Calendar tenure","Recorded state","Remarks","Updated at IST","Updated by"];
  hrRegisterRows_=hrPostingRows_.filter(r=>(filter==="all"||filter==="active"&&!r.archived||filter==="archived"&&r.archived||filter==="open"&&!r.archived&&r.joined&&!r.relieved)&&(!search||Object.values(r).join(" ").toLowerCase().includes(search))).sort((a,b)=>String(a.name).localeCompare(String(b.name))||String(b.joined||b.orderDate||"").localeCompare(String(a.joined||a.orderDate||""))).map(r=>({posting:r,cells:[r.name,r.code,r.previousOffice,r.office,r.station,r.designation,r.reference,r.orderDate,r.joined,r.relieved,hrPostingTenure_(r,today),hrPostingState_(r),r.remarks,r.updatedAt,r.updatedBy]}));
  d.querySelector("[data-service-summary]").textContent=hrPostingLoaded_?hrRegisterRows_.length+" matching of "+hrPostingRows_.length+" recorded postings":"Data unavailable";
  d.querySelector("[data-service-results]").innerHTML=hrRegisterRows_.length?'<table><thead><tr><th>Sl No.</th>'+hrRegisterHeaders_.map(v=>'<th>'+escapeHtml(v)+'</th>').join("")+'<th>Action</th></tr></thead><tbody>'+hrRegisterRows_.map((r,i)=>'<tr><td>'+(i+1)+'</td>'+r.cells.map(v=>'<td>'+escapeHtml(v||"—")+'</td>').join("")+'<td><button type="button" data-posting-edit="'+i+'"'+(hrPostingBusy_?" disabled":"")+'>Edit</button> <button type="button" data-posting-revisions="'+i+'"'+(hrPostingBusy_?" disabled":"")+'>History</button></td></tr>').join("")+'</tbody></table>':'<p class="hr-service-empty">'+(hrPostingLoaded_?"No matching posting records.":"Refresh to load posting history.")+'</p>';
  d.querySelector("[data-posting-add]").disabled=!hrPostingLoaded_||hrPostingBusy_;
  d.querySelector("[data-posting-refresh]").disabled=hrPostingBusy_;
  for(const s of ["[data-service-export]","[data-service-xlsx]"])d.querySelector(s).disabled=!hrPostingLoaded_||hrPostingBusy_||!hrRegisterRows_.length;
  d.querySelectorAll("[data-service-mode]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.serviceMode==="posting-history")));
}
async function hrPostingRequest_(action,data,accept,clear=false){
  const d=document.getElementById("hrServiceDialog");if(!hrPostingEnabled_()||!d.open||hrPostingBusy_)return;
  const token=state.token,generation=++hrPostingGeneration_;hrPostingBusy_=true;hrAuditDialogBusy_(d,true);
  if(clear){hrPostingLoaded_=false;hrPostingRows_=[];}hrRegisterRender_();
  try{const response=await apiRequest(action,data);if(token===state.token&&generation===hrPostingGeneration_&&hrPostingEnabled_()&&d.open)accept(response);}
  catch(error){if(token===state.token&&generation===hrPostingGeneration_){if(error.code==="MODULE_DISABLED")hrPostingApply_(false);else{hrPostingLoaded_=false;hrPostingRows_=[];d.querySelector("[data-posting-history]").textContent="";}showToast("Posting operation not confirmed. Refresh before retrying. "+friendlyError(error),true);}}
  finally{if(token===state.token){hrAuditDialogBusy_(d,false);if(generation===hrPostingGeneration_){hrPostingBusy_=false;hrRegisterRender_();}}}
}
function hrPostingAccept_(response){if(!Array.isArray(response.records))throw Error("Invalid posting response.");hrPostingRows_=response.records;hrPostingLoaded_=true;}
function hrPostingLoad_(){const d=document.getElementById("hrServiceDialog");d.querySelector("[data-posting-history]").textContent="";return hrPostingRequest_("getPostingRecords",{},hrPostingAccept_,true);}
function hrPostingEdit_(record){
  if(!hrPostingEnabled_()||!hrPostingLoaded_||hrPostingBusy_)return;
  const f=document.querySelector("[data-posting-form]");f.reset();f.dataset.id=record?.id||hrSecureRequestId_();f.dataset.revision=record?.revision||"";
  const code=f.elements.code;code.replaceChildren(new Option("Choose employee",""));for(const e of state.employees){if(e["Employee Code"])code.add(new Option(e["Employee Name"]+" · "+e["Employee Code"],e["Employee Code"]));}
  if(record&&!Array.from(code.options).some(o=>o.value===record.code))code.add(new Option(record.name+" · "+record.code,record.code));
  code.value=record?.code||"";code.disabled=Boolean(record);
  for(const key of ["previousOffice","office","station","designation","reference","orderDate","joined","relieved","remarks"])f.elements[key].value=record?.[key]||"";
  f.elements.archived.checked=Boolean(record?.archived);f.elements.joined.max=hrRetirementToday_();f.elements.relieved.max=hrRetirementToday_();f.hidden=false;
}
function hrPostingInit_(){
  const d=document.getElementById("hrServiceDialog"),f=d?.querySelector("[data-posting-form]"),setting=document.getElementById("hrPostingSetting");if(!f||!setting)return;
  setting.querySelector("button").addEventListener("click",()=>{
    const enabled=setting.querySelector("input").checked;
    if(!hrAdminReady_.posting||hrAdminBusy_||!confirm((enabled?"Enable":"Disable")+" posting history? Saved records will be retained.")){hrPostingSettingsControls_();return;}
    hrAdminSave_("posting","setPostingModule",{enabled},r=>{if(typeof r?.enabled!=="boolean")throw Error("Setting not confirmed.");hrPostingApply_(r.enabled);showToast(r.enabled?"Posting history enabled.":"Posting history disabled; data retained.");});
  });
  d.querySelector("[data-posting-refresh]").addEventListener("click",hrPostingLoad_);
  d.querySelector("[data-posting-filter]").addEventListener("change",hrRegisterRender_);
  d.querySelector("[data-posting-add]").addEventListener("click",()=>hrPostingEdit_(null));
  f.elements.code.addEventListener("change",()=>{const e=findEmployee(f.elements.code.value);if(e&&!f.dataset.revision)f.elements.designation.value=e.Designation||"";});
  f.querySelector("[data-posting-cancel]").addEventListener("click",()=>{f.hidden=true;});
  f.addEventListener("submit",e=>{
    e.preventDefault();if(!hrPostingEnabled_()||!hrPostingLoaded_||hrPostingBusy_||!f.reportValidity())return;
    const data={id:f.dataset.id,revision:f.dataset.revision,archived:f.elements.archived.checked};
    for(const key of ["code","previousOffice","office","station","designation","reference","orderDate","joined","relieved","remarks"])data[key]=f.elements[key].value.trim();
    if(data.relieved&&(!data.joined||data.relieved<data.joined)){showToast("Relieving date cannot precede joining date.",true);return;}
    const button=f.querySelector("button[type=submit]");button.disabled=true;
    hrPostingRequest_("savePostingRecord",data,r=>{hrPostingAccept_(r);f.hidden=true;d.querySelector("[data-posting-history]").textContent="";showToast("Posting revision saved. Employee master unchanged.");}).finally(()=>{button.disabled=false;});
  });
  d.addEventListener("click",e=>{
    if(hrRegisterMode_!=="posting-history"||!hrPostingEnabled_()||hrPostingBusy_)return;
    const edit=e.target.closest("[data-posting-edit]"),history=e.target.closest("[data-posting-revisions]");
    if(edit){const row=hrRegisterRows_[Number(edit.dataset.postingEdit)];if(row?.posting)hrPostingEdit_(row.posting);}
    if(history){const row=hrRegisterRows_[Number(history.dataset.postingRevisions)];if(!row?.posting)return;
      hrPostingRequest_("getPostingHistory",{id:row.posting.id},r=>{if(!Array.isArray(r.records))throw Error("Invalid revision response.");d.querySelector("[data-posting-history]").innerHTML='<h3>Revision history'+(r.truncated?" — latest 100":"")+'</h3>'+r.records.map(v=>'<div class="hr-posting-revision"><strong>'+escapeHtml(v.updatedAt+" IST · "+v.updatedBy)+'</strong><p>'+escapeHtml([v.name,v.previousOffice,v.office,v.station,v.designation,v.reference,v.orderDate,v.joined,v.relieved,hrPostingState_(v),v.remarks].filter(Boolean).join(" · "))+'</p></div>').join("");});
    }
  });
  d.addEventListener("close",()=>{hrPostingGeneration_++;hrPostingBusy_=false;hrPostingLoaded_=false;hrPostingRows_=[];f.reset();f.elements.code.textContent="";f.hidden=true;d.querySelector("[data-posting-history]").textContent="";});
}
document.addEventListener("DOMContentLoaded",hrPostingInit_);


/* Global command search. Uses only loaded employee identities and existing,
   authorized UI actions. No external lookup, stored search history or API writes. */
const hrGlobalCommands_=[
  ["sidebarHomeButton","Employee Directory","directory staff employees home"],
  ["hrAttentionButton","Attention Centre","alerts deadlines upcoming retirement verification"],
  ["hrWorkButton","Pending Work","tasks overdue completed history progress"],
  ["workDiaryButton","Work Diary","notes office diary journal calendar"],
  ["stickyNotesButton","Targets & Reminders","reminder target deadline sticky"],
  ["hrAdminReminderButton","Administrative reminders","recurring scheduled employee deadline follow up"],
  ["fileRegisterButton","File Register","files correspondence subject register"],
  ["hrServiceButton","Service Registers","establishment service register"],
  ["reportsButton","Reports & Print","report statement export excel pdf print"],
  ["fr56Open","FR 56(j) Register","fr56 fr 56 j review"],
  ["hrCustomButton","Custom Registers","configurable registers"],
  ["hrHealthButton","System Health","integrity checks data health"],
  ["addEmployeeButton","Add employee","new staff create employee"],
  ["refreshButton","Refresh employee directory","reload sync update"],
  ["administrationButton","Administration Centre","settings modules permissions security storage layout"],
  ["hrNoticeSettingsButton","Noticeboard Management","ticker moving text pending work notices color background"],
  ["backupButton","Backup & Recovery","backup snapshot restore csv"],
  ["customizeStatsButton","Customize statistics","cards counts layout"],
  ["changePasswordButton","Change password","security credentials password"]
];
const hrGlobalRegisterNames_=[
  ["retirement","Retirement register","retiring superannuation dor"],
  ["strength","Working strength register","group designation staff count"],
  ["sensitive","Post sensitivity register","sensitive classification tenure"],
  ["movement","Recorded movement","joining relieving exit"],
  ["macp","MACP monitoring","career progression stage"],
  ["apar","APAR monitoring","annual performance report"],
  ["posting-history","Transfer & Posting History","posting transfer station tenure"]
];
let hrGlobalResults_=[],hrGlobalIndex_=0,hrGlobalEmployeeCache_=null,hrGlobalEmployeeSource_=null;
function hrGlobalNormalize_(value){return String(value??"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();}
function hrGlobalScore_(query,title,detail,keywords=""){
  const q=hrGlobalNormalize_(query),t=hrGlobalNormalize_(title),d=hrGlobalNormalize_(detail),k=hrGlobalNormalize_(keywords);
  if(!q)return 1;
  if(q===t)return 120;
  if(q===d)return 115;
  if(t.startsWith(q))return 100;
  if(d.startsWith(q))return 90;
  const all=[t,d,k].join(" "),words=q.split(/\s+/);
  if(!words.every(w=>all.includes(w)))return -1;
  return t.includes(q)?80:d.includes(q)?70:k.includes(q)?60:40+words.filter(w=>t.includes(w)).length;
}
function hrGlobalAllowed_(target){
  if(!state.token||refs.dashboardView.hidden||!target||target.hidden||target.disabled)return false;
  if(target.id==="hrAdminReminderButton"&&!hrReminderEnabled_())return false;
  if(target.classList.contains("admin-only")&&state.role!=="admin")return false;
  // File Register viewer permission is enforced separately by the server.
  // Do not advertise it to viewers through this additional navigation path.
  if(target.id==="fileRegisterButton"&&state.role!=="admin")return false;
  if(target.id==="hrCustomButton"&&!hrCustomAvailable_())return false;
  return true;
}
function hrGlobalEmployeeItems_(){
  if(hrGlobalEmployeeSource_===state.employees&&hrGlobalEmployeeCache_)return hrGlobalEmployeeCache_;
  hrGlobalEmployeeSource_=state.employees;
  hrGlobalEmployeeCache_=state.employees.filter(e=>String(e["Employee Code"]||"").trim()).map(e=>({kind:"employee",id:String(e["Employee Code"]),title:String(e["Employee Name"]||"Employee"),detail:[e["Employee Code"],e.Designation,e.Grp?"Group "+e.Grp:""].filter(Boolean).join(" · "),keywords:"employee staff"}));
  return hrGlobalEmployeeCache_;
}
function hrGlobalItems_(query,category){
  let rows=[];
  if(category==="all"||category==="actions")rows.push(...hrGlobalCommands_.filter(([id])=>hrGlobalAllowed_(document.getElementById(id))).map(([id,title,keywords])=>({kind:"action",id,title,detail:"Dashboard action",keywords})));
  if(category==="all"||category==="registers"){
    rows.push(...hrGlobalRegisterNames_.filter(([id])=>{const el=document.querySelector('[data-service-mode="'+id+'"]');return el&&!el.hidden&&!el.disabled;}).map(([id,title,keywords])=>({kind:"register",id,title,detail:"Service register",keywords})));
    rows.push(...Array.from(refs.reportType.options).filter(o=>!o.hidden&&!o.disabled).map(o=>({kind:"report",id:o.value,title:o.textContent.trim(),detail:"Report · configure and generate",keywords:"report statement print excel"})));
  }
  if((category==="all"||category==="employees")&&(query.trim()||category==="employees")&&state.attentionEmployeeLoadedAt)rows.push(...hrGlobalEmployeeItems_());
  return rows.map((r,i)=>({...r,score:hrGlobalScore_(query,r.title,r.detail,r.keywords),order:i})).filter(r=>r.score>=0).sort((a,b)=>b.score-a.score||a.order-b.order);
}
function hrGlobalSearchReset_(){
  hrGlobalResults_=[];hrGlobalIndex_=0;hrGlobalEmployeeCache_=null;hrGlobalEmployeeSource_=null;
  const d=document.getElementById("hrGlobalSearchDialog");if(!d)return;
  d.querySelector("[data-global-query]").value="";d.querySelector("[data-global-category]").value="all";d.querySelector("[data-global-results]").textContent="";d.querySelector("[data-global-status]").textContent="";
  if(d.open)d.close();
}
function hrGlobalSearchOpen_(){
  const d=document.getElementById("hrGlobalSearchDialog");
  if(!d||!state.token||refs.dashboardView.hidden||state.inlineEditCode||refs.employeeDialog?.open)return;
  if(document.querySelector("dialog[open]:not(#hrGlobalSearchDialog)"))return;
  for(const id of ["hrHeaderMenu","hrDirectoryTools","hrQuickFilters"]){const el=document.getElementById(id);if(el)el.open=false;}
  if(isMobileSidebarWidth())closeMobileSidebar();
  if(!d.open){d.querySelector("[data-global-query]").value="";d.querySelector("[data-global-category]").value="all";d.showModal();}
  hrGlobalSearchRender_();d.querySelector("[data-global-query]").focus();
}
function hrGlobalSearchRender_(){
  const d=document.getElementById("hrGlobalSearchDialog");if(!d?.open||!state.token)return;
  const q=d.querySelector("[data-global-query]").value,c=d.querySelector("[data-global-category]").value,all=hrGlobalItems_(q,c);
  hrGlobalResults_=all.slice(0,30);hrGlobalIndex_=0;
  const kinds={action:"Action",register:"Register",report:"Report",employee:"Employee"};
  d.querySelector("[data-global-status]").textContent=all.length?(all.length>30?"Showing 30 of "+all.length+" matches. Refine your search.":all.length+" matching results."):"No matching results. Try a name, employee code or module.";
  d.querySelector("[data-global-results]").innerHTML=hrGlobalResults_.map((row,i)=>'<button type="button" class="hr-global-result" data-global-result="'+i+'" aria-label="'+escapeAttribute(row.title+" — "+row.detail)+'"><span><strong>'+escapeHtml(row.title)+'</strong><small>'+escapeHtml(row.detail)+'</small></span><small class="hr-global-kind">'+kinds[row.kind]+'</small></button>').join("");
  hrGlobalSelect_(0,false);
}
function hrGlobalSelect_(index,scroll){
  const d=document.getElementById("hrGlobalSearchDialog"),buttons=Array.from(d.querySelectorAll("[data-global-result]"));
  if(!buttons.length)return;
  hrGlobalIndex_=Math.max(0,Math.min(index,buttons.length-1));buttons.forEach((b,i)=>b.classList.toggle("is-current",i===hrGlobalIndex_));
  if(scroll)buttons[hrGlobalIndex_].scrollIntoView({block:"nearest"});
}
function hrGlobalExecute_(index){
  const row=hrGlobalResults_[index],d=document.getElementById("hrGlobalSearchDialog");
  if(!row||!d.open||!state.token||refs.dashboardView.hidden)return;
  if(row.kind==="employee"){
    const matches=state.employees.filter(e=>String(e["Employee Code"]||"")===row.id);
    if(matches.length!==1){showToast("Employee code is missing or duplicated. Refresh and verify.",true);return;}
    d.close();openEmployeeDetails(matches[0]);return;
  }
  if(row.kind==="action"){
    const target=document.getElementById(row.id);if(!hrGlobalAllowed_(target))return;
    d.close();target.click();return;
  }
  if(row.kind==="register"){
    const target=document.querySelector('[data-service-mode="'+row.id+'"]');
    if(!target||target.hidden||target.disabled)return;
    d.close();document.getElementById("hrServiceButton").click();target.click();return;
  }
  if(row.kind==="report"){
    const opt=Array.from(refs.reportType.options).find(o=>o.value===row.id&&!o.hidden&&!o.disabled);
    if(!opt)return;
    d.close();document.getElementById("reportsButton").click();refs.reportType.value=row.id;updateReportControls();refs.reportType.focus();
  }
}
function hrGlobalSearchInit_(){
  const d=document.getElementById("hrGlobalSearchDialog");if(!d)return;
  const q=d.querySelector("[data-global-query]");document.getElementById("hrGlobalSearchButton").addEventListener("click",hrGlobalSearchOpen_);
  q.addEventListener("input",hrGlobalSearchRender_);d.querySelector("[data-global-category]").addEventListener("change",hrGlobalSearchRender_);
  d.addEventListener("click",e=>{const b=e.target.closest("[data-global-result]");if(b)hrGlobalExecute_(Number(b.dataset.globalResult));});
  d.addEventListener("keydown",e=>{
    if(e.target!==q)return;
    if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();hrGlobalSelect_(hrGlobalIndex_+(e.key==="ArrowDown"?1:-1),true);}
    else if(e.key==="Enter"){e.preventDefault();hrGlobalExecute_(hrGlobalIndex_);}
  });
  d.addEventListener("close",()=>{hrGlobalResults_=[];hrGlobalIndex_=0;q.value="";d.querySelector("[data-global-results]").textContent="";d.querySelector("[data-global-status]").textContent="";});
}
document.addEventListener("DOMContentLoaded",hrGlobalSearchInit_);


/* Mobile cards are a read-only projection of the same filtered employee records.
   Editing uses the existing authorized full form; inline/table editing stays intact. */
const hrMobileMedia_=window.matchMedia("(max-width: 899px)");
const hrMobilePrefKey_="adg-hr-mobile-directory-view-v1";
let hrMobileChoice_="cards",hrMobileLimit_=30,hrMobileSource_=null;
function hrMobileRead_(){try{return localStorage.getItem(hrMobilePrefKey_)==="table"?"table":"cards";}catch{return "cards";}}
function hrMobileMode_(){return !hrMobileMedia_.matches||state.inlineEditCode||state.headerEditEnabled?"table":hrMobileChoice_;}
function hrMobileReset_(){
  hrMobileLimit_=30;hrMobileSource_=null;
  const list=document.getElementById("hrMobileCards");if(list)list.textContent="";
  const more=document.getElementById("hrMobileMore");if(more)more.hidden=true;
  const status=document.getElementById("hrMobileCardSummary");if(status)status.textContent="";
}
function hrMobileRender_(){
  const d=refs.dashboardView,list=document.getElementById("hrMobileCards"),panel=document.getElementById("hrMobileDirectory"),more=document.getElementById("hrMobileMore");
  if(!d||!list||!panel||!more)return;
  const mode=hrMobileMode_(),allowed=Boolean(state.token&&!d.hidden);
  d.dataset.mobileDirectory=mode;
  panel.hidden=!allowed||mode!=="cards";
  document.querySelectorAll("[data-mobile-view]").forEach(b=>{b.setAttribute("aria-pressed",String(b.dataset.mobileView===mode));b.disabled=Boolean(state.inlineEditCode||state.headerEditEnabled);});
  if(!allowed||mode!=="cards"){list.textContent="";more.hidden=true;return;}
  if(hrMobileSource_!==state.filtered){hrMobileSource_=state.filtered;hrMobileLimit_=30;}
  const rows=state.filtered.slice(0,hrMobileLimit_),total=state.filtered.length;
  list.innerHTML=rows.map((e,i)=>{
    const code=String(e["Employee Code"]||""),name=String(e["Employee Name"]||"Employee name not recorded"),designation=String(e.Designation||"Designation not recorded"),status=strengthStatus(e),group=String(e.Grp||""),dor=hrProfileDate_(e.DoR);
    return '<article class="hr-mobile-card"><button type="button" class="hr-mobile-card-main" data-mobile-profile="'+i+'" aria-label="Open profile for '+escapeAttribute(name)+'"'+(!code?" disabled":"")+'><span class="hr-mobile-avatar" aria-hidden="true">'+escapeHtml(initials(name))+'</span><span class="hr-mobile-card-copy"><strong>'+escapeHtml(name)+'</strong><span>'+escapeHtml(designation)+'</span><small>'+escapeHtml([code,group?(/^(group|grp)\s/i.test(group)?group:"Group "+group):""].filter(Boolean).join(" · "))+'</small></span><span aria-hidden="true" class="hr-mobile-arrow">›</span></button><div class="hr-mobile-card-meta"><span class="badge strength '+strengthClass(status)+'">'+escapeHtml(status)+(hrAutoRetired_(e)?' <small>Auto</small>':"")+'</span>'+(dor?'<span class="hr-mobile-dor">DoR: '+escapeHtml(formatDate(toIsoLocal(dor)))+'</span>':"")+(state.role==="admin"&&code?'<button type="button" class="hr-mobile-edit" data-mobile-edit="'+i+'">Edit</button>':"")+'</div></article>';
  }).join("");
  if(!total){list.innerHTML='<p class="hr-mobile-empty">'+(state.attentionEmployeeLoadedAt?"No matching employee found. Try another search or filter.":"Employee data not loaded. Use Refresh to load records.")+'</p>';}
  document.getElementById("hrMobileCardSummary").textContent="Showing "+rows.length+" of "+total+" matching employee"+(total===1?"":"s");
  more.hidden=rows.length>=total;more.textContent="Show "+Math.min(30,Math.max(0,total-rows.length))+" more employees";
}
function hrMobileInit_(){
  hrMobileChoice_=hrMobileRead_();
  const d=document.getElementById("hrMobileDirectory");if(!d)return;
  document.querySelectorAll("[data-mobile-view]").forEach(b=>b.addEventListener("click",()=>{
    if(!state.token||refs.dashboardView.hidden||state.inlineEditCode||state.headerEditEnabled)return;
    hrMobileChoice_=b.dataset.mobileView==="table"?"table":"cards";
    try{localStorage.setItem(hrMobilePrefKey_,hrMobileChoice_);}catch{}
    hrMobileRender_();
    if(hrMobileChoice_==="table")requestAnimationFrame(updateDirectoryScrollButtons);
  }));
  document.getElementById("hrMobileMore").addEventListener("click",()=>{hrMobileLimit_+=30;hrMobileRender_();});
  d.addEventListener("click",e=>{
    const b=e.target.closest("[data-mobile-profile],[data-mobile-edit]");if(!b||!state.token||refs.dashboardView.hidden||hrMobileMode_()!=="cards")return;
    const edit=b.hasAttribute("data-mobile-edit"),i=Number(edit?b.dataset.mobileEdit:b.dataset.mobileProfile),row=state.filtered[i];
    if(!row||!Number.isInteger(i)||i<0||i>=hrMobileLimit_)return;
    const code=String(row["Employee Code"]||""),matches=state.employees.filter(e=>String(e["Employee Code"]||"")===code&&code);
    if(matches.length!==1){showToast("Employee code is missing or duplicated. Refresh and verify.",true);return;}
    if(edit){if(state.role==="admin")openEmployeeDialog(matches[0]);}
    else openEmployeeDetails(matches[0]);
  });
  hrMobileMedia_.addEventListener("change",()=>{hrMobileRender_();requestAnimationFrame(updateDirectoryScrollButtons);});
  document.getElementById("hrMobileMenuButton")?.addEventListener("click",()=>{if(state.token&&!refs.dashboardView.hidden&&hrMobileMedia_.matches)toggleSidebar();});
  hrMobileRender_();
}
document.addEventListener("DOMContentLoaded",hrMobileInit_);


/* Optional administrative reminders, accessed from the existing reminder centre. */
let hrReminderAvailable_=false,hrReminderActive_=false,hrReminderRows_=[],hrReminderLoaded_=false,hrReminderBusy_=false,hrReminderGeneration_=0,hrReminderVisible_=[];
function hrReminderEnabled_(){return Boolean(state.token&&state.role==="admin"&&hrReminderAvailable_&&hrReminderActive_&&!refs.dashboardView.hidden);}
function hrReminderClear_(){hrReminderGeneration_++;hrReminderBusy_=false;hrReminderLoaded_=false;hrReminderRows_=[];hrReminderVisible_=[];const d=document.getElementById("hrAdminReminderDialog");if(!d)return;d.querySelector("[data-reminder-results]").textContent="";d.querySelector("[data-reminder-history]").textContent="";d.querySelector("[data-reminder-status]").textContent="";d.querySelector("form").reset();d.querySelector("form").elements.code.textContent="";d.querySelector("form").hidden=true;}
function hrReminderApply_(enabled){hrReminderActive_=enabled===true;const b=document.getElementById("hrAdminReminderButton");if(b)b.hidden=!hrReminderEnabled_();if(!enabled){const d=document.getElementById("hrAdminReminderDialog");if(d?.open)d.close();hrReminderClear_();}}
function hrReminderSettings_(){const s=document.getElementById("hrReminderSetting");if(!s)return;const ready=hrAdminAllowed_()&&hrReminderAvailable_&&hrAdminReady_.reminders&&!hrAdminBusy_&&!hrSanctionBusy_&&!hrReviewBusy_;s.querySelector("input").checked=hrReminderEnabled_();s.querySelector("input").disabled=!ready;s.querySelector("button").disabled=!ready;s.querySelector("[role=status]").textContent=!hrReminderAvailable_?"Requires backend v1.6.17.":!hrAdminReady_.reminders?"Not verified — refresh settings.":hrReminderEnabled_()?"Enabled":"Disabled — records retained";}
function hrReminderDue_(r,today){if(r.status!=="Open")return r.status;const days=hrAttentionDays_(r.due,today);return days===null?"Verify date":days<0?"Overdue":days===0?"Due today":days<=r.advance?"Advance warning":"Upcoming";}
function hrReminderRender_(){const d=document.getElementById("hrAdminReminderDialog");if(!d?.open||!hrReminderEnabled_())return;const today=hrProfileDate_(hrRetirementToday_()),q=d.querySelector("[data-reminder-search]").value.trim().toLowerCase(),filter=d.querySelector("[data-reminder-filter]").value;
  hrReminderVisible_=hrReminderRows_.filter(r=>{const due=hrReminderDue_(r,today);return (filter==="all"||filter==="open"&&r.status==="Open"||filter==="attention"&&["Overdue","Due today","Advance warning"].includes(due)||filter==="closed"&&r.status!=="Open")&&(!q||[r.title,r.code,r.name,r.details,r.priority].join(" ").toLowerCase().includes(q));}).sort((a,b)=>a.due.localeCompare(b.due)||a.title.localeCompare(b.title));
  d.querySelector("[data-reminder-status]").textContent=hrReminderLoaded_?hrReminderVisible_.length+" matching · "+hrReminderRows_.filter(r=>["Overdue","Due today","Advance warning"].includes(hrReminderDue_(r,today))).length+" require attention. Warnings appear here while using the dashboard; no email or push delivery.":"Register not loaded. Use Refresh.";
  d.querySelector("[data-reminder-results]").innerHTML=hrReminderVisible_.length?hrReminderVisible_.map((r,i)=>'<article class="hr-admin-reminder-card"><div><strong>'+escapeHtml(r.title)+'</strong><p>'+escapeHtml([r.name,r.code,r.priority+" priority",r.repeat==="None"?"One-time":r.repeat].filter(Boolean).join(" · "))+'</p><p>Due '+escapeHtml(formatDate(r.due))+' · '+escapeHtml(hrReminderDue_(r,today))+' · '+Number(r.advance)+'-day warning</p>'+(r.details?'<p>'+escapeHtml(r.details)+'</p>':"")+(r.lastCompletedDue?'<small>Last completed occurrence: '+escapeHtml(formatDate(r.lastCompletedDue))+'</small>':"")+'</div><div class="hr-custom-actions">'+(r.status==="Open"?'<button type="button" data-reminder-edit="'+i+'">Edit</button><button type="button" data-reminder-complete="'+i+'">Complete</button><button type="button" data-reminder-archive="'+i+'">Archive</button>':"")+'<button type="button" data-reminder-revisions="'+i+'">History</button></div></article>').join(""):'<p>No matching reminders.</p>';
  d.querySelectorAll("[data-reminder-add],[data-reminder-export],[data-reminder-edit],[data-reminder-complete],[data-reminder-archive],[data-reminder-revisions]").forEach(b=>b.disabled=!hrReminderLoaded_||hrReminderBusy_);d.querySelector("[data-reminder-refresh]").disabled=hrReminderBusy_;d.querySelector("form button[type=submit]").disabled=hrReminderBusy_;
}
async function hrReminderRequest_(action,data,accept,clear=false){const d=document.getElementById("hrAdminReminderDialog");if(!d.open||!hrReminderEnabled_()||hrReminderBusy_)return;const token=state.token,g=++hrReminderGeneration_;hrReminderBusy_=true;hrAuditDialogBusy_(d,true);if(clear){hrReminderLoaded_=false;hrReminderRows_=[];}hrReminderRender_();try{const r=await apiRequest(action,data);if(token===state.token&&g===hrReminderGeneration_&&hrReminderEnabled_()&&d.open)accept(r);}catch(error){if(token===state.token&&g===hrReminderGeneration_){if(error.code==="MODULE_DISABLED")hrReminderApply_(false);else{hrReminderLoaded_=false;hrReminderRows_=[];}showToast("Reminder operation not confirmed. Refresh before retrying. "+friendlyError(error),true);}}finally{if(token===state.token){hrAuditDialogBusy_(d,false);if(g===hrReminderGeneration_){hrReminderBusy_=false;hrReminderRender_();}}}}
function hrReminderAccept_(r){if(!Array.isArray(r.records))throw Error("Invalid reminder response.");hrReminderRows_=r.records;hrReminderLoaded_=true;}
function hrReminderLoad_(){return hrReminderRequest_("getAdminReminders",{},hrReminderAccept_,true);}
function hrReminderEdit_(r){if(!hrReminderLoaded_||hrReminderBusy_)return;const f=document.querySelector("#hrAdminReminderDialog form");f.reset();f.dataset.id=r?.id||hrSecureRequestId_();f.dataset.revision=r?.revision||"";f.elements.code.replaceChildren(new Option("Office-wide task",""));for(const e of state.employees){if(e["Employee Code"])f.elements.code.add(new Option(e["Employee Name"]+" · "+e["Employee Code"],e["Employee Code"]));}if(r?.code&&!Array.from(f.elements.code.options).some(o=>o.value===r.code))f.elements.code.add(new Option(r.name+" · "+r.code,r.code));for(const key of ["title","details","code","due","priority","repeat","advance"])if(r)f.elements[key].value=r[key]??"";f.hidden=false;}
function hrReminderInit_(){const d=document.getElementById("hrAdminReminderDialog"),setting=document.getElementById("hrReminderSetting"),f=d?.querySelector("form");if(!d||!setting||!f)return;
  setting.querySelector("button").addEventListener("click",()=>{const enabled=setting.querySelector("input").checked;if(!hrAdminReady_.reminders||hrAdminBusy_||!confirm((enabled?"Enable":"Disable")+" administrative reminders? Records will be retained.")){hrReminderSettings_();return;}hrAdminSave_("reminders","setAdminReminderModule",{enabled},r=>{if(typeof r?.enabled!=="boolean")throw Error("Setting not confirmed.");hrReminderApply_(r.enabled);showToast("Administrative reminder setting saved.");});});
  document.getElementById("hrAdminReminderButton").addEventListener("click",()=>{if(!hrReminderEnabled_()||hrReminderBusy_)return;if(refs.stickyNotesDialog.open)refs.stickyNotesDialog.close();if(!d.open)d.showModal();hrReminderLoad_();});
  d.querySelector("[data-reminder-refresh]").addEventListener("click",hrReminderLoad_);d.querySelector("[data-reminder-search]").addEventListener("input",hrReminderRender_);d.querySelector("[data-reminder-filter]").addEventListener("change",hrReminderRender_);d.querySelector("[data-reminder-add]").addEventListener("click",()=>hrReminderEdit_(null));d.querySelector("[data-reminder-cancel]").addEventListener("click",()=>f.hidden=true);
  f.addEventListener("submit",e=>{e.preventDefault();if(!hrReminderEnabled_()||!hrReminderLoaded_||hrReminderBusy_||!f.reportValidity())return;const data={id:f.dataset.id,revision:f.dataset.revision,operation:"save"};for(const k of ["title","details","code","due","priority","repeat","advance"])data[k]=f.elements[k].value;hrReminderRequest_("saveAdminReminder",data,r=>{hrReminderAccept_(r);f.hidden=true;showToast("Reminder saved.");});});
  d.addEventListener("click",e=>{if(!hrReminderEnabled_()||!hrReminderLoaded_||hrReminderBusy_)return;const b=e.target.closest("[data-reminder-edit],[data-reminder-complete],[data-reminder-archive],[data-reminder-revisions]");if(!b)return;const action=["edit","complete","archive","revisions"].find(k=>b.hasAttribute("data-reminder-"+k)),r=hrReminderVisible_[Number(b.getAttribute("data-reminder-"+action))];if(!r)return;if(action==="edit")return hrReminderEdit_(r);if(action==="revisions")return hrReminderRequest_("getAdminReminderHistory",{id:r.id},result=>{if(!Array.isArray(result.records))throw Error("Invalid history.");d.querySelector("[data-reminder-history]").innerHTML="<h3>Revision history"+(result.truncated?" (latest 100)":"")+"</h3>"+result.records.map(v=>"<p>"+escapeHtml([v.updatedAt,v.updatedBy,v.title,v.due,v.status,v.lastCompletedDue?"Completed occurrence "+v.lastCompletedDue:""].filter(Boolean).join(" · "))+"</p>").join("");});if(confirm(action==="complete"?(r.repeat==="None"?"Complete this reminder?":"Complete this occurrence and advance to the next scheduled date?"):"Archive this reminder? History is retained."))hrReminderRequest_("saveAdminReminder",{id:r.id,revision:r.revision,operation:action},hrReminderAccept_);});
  d.querySelector("[data-reminder-export]").addEventListener("click",()=>{if(!hrReminderEnabled_()||!hrReminderLoaded_||hrReminderBusy_)return;hrXlsxDownload_({headers:["Title","Employee code","Employee","Due date","Priority","Recurrence","Advance days","Status","Last completed due","Details"],rows:hrReminderVisible_.map(r=>[r.title,r.code,r.name,r.due,r.priority,r.repeat,r.advance,r.status,r.lastCompletedDue,r.details]),title:"Administrative reminders",basis:"Recorded deadlines; no automatic notification or statutory due-date calculation.",filename:"HR_Administrative_Reminders"});});
  d.addEventListener("close",hrReminderClear_);
}
document.addEventListener("DOMContentLoaded",hrReminderInit_);


/* Prevent close/reopen races during writes; logout still closes dialogs directly. */
function hrAuditDialogBusy_(dialog,busy){
  if(!dialog)return;
  if(busy)dialog.dataset.auditBusy="true";else delete dialog.dataset.auditBusy;
  dialog.querySelectorAll('[data-close-dialog="'+dialog.id+'"]').forEach(b=>{b.disabled=Boolean(busy);});
}
function hrAuditInit_(){
  for(const id of ["hrBackupCentreDialog","hrCustomDialog","hrServiceDialog","hrAdminReminderDialog"]){
    const d=document.getElementById(id);if(!d)continue;
    d.addEventListener("cancel",e=>{if(d.dataset.auditBusy==="true")e.preventDefault();});
    d.addEventListener("close",()=>hrAuditDialogBusy_(d,false));
    d.addEventListener("click",e=>{if(d.dataset.auditBusy==="true"&&e.target.closest("[data-close-dialog]")){e.preventDefault();e.stopImmediatePropagation();}},true);
  }
}
document.addEventListener("DOMContentLoaded",hrAuditInit_);


/* Two-line noticeboard. Uses the authenticated alert snapshot only.
   Manual notices/preferences are local to the signed-in account on this browser.
   No employee or task records are written to browser storage by this feature. */
let hrNoticeOwner_="",hrNoticeConfig_=null,hrNoticePaused_=[false,false],hrNoticeOffice_=null,hrNoticeDraftRevision_="",hrNoticeBusy_=false;
function hrNoticeOfficeAccept_(value){
  hrNoticeOffice_=value&&typeof value.revision==="string"&&value.revision.length<=64&&(value.config===null||Array.isArray(value.config?.lines)&&value.config.lines.length===2)?value:null;
  const launch=document.getElementById("hrNoticeSettingsButton");if(launch)launch.hidden=Boolean(hrNoticeOffice_?.config&&state.role!=="admin");
}
function hrNoticeNormalize_(raw,admin){
  const defaults=[{source:"summary",text:"",fg:"#173e51",bg:"#eaf5f6",accent:"#17685d"},{source:admin?"subjects":"attention",text:"",fg:"#7d301d",bg:"#fff5e7",accent:"#a34b16"}];
  const allowed=["off","summary","attention","manual",...(admin?["subjects"]:[])];
  const date=v=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&hrProfileDate_(v)?v:"";
  const color=(v,fallback)=>typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v)?v:fallback;
  return {enabled:raw?.enabled!==false,speed:[25,45,70].includes(raw?.speed)?raw.speed:45,lines:defaults.map((d,i)=>{
    const v=raw?.lines?.[i]||{};
    return {source:allowed.includes(v.source)?v.source:d.source,text:typeof v.text==="string"?v.text.replace(/\r\n?/g,"\n").trim().slice(0,600):"",fg:color(v.fg,d.fg),bg:color(v.bg,d.bg),accent:color(v.accent,d.accent),start:date(v.start),end:date(v.end),speed:[25,45,70].includes(v.speed)?v.speed:([25,45,70].includes(raw?.speed)?raw.speed:45)};
  })};
}
function hrNoticeKey_(){return "hrNoticeboardV1:"+encodeURIComponent(String(state.username||"").toLowerCase())+":"+state.role;}
function hrNoticeRead_(){
  if(hrNoticeOffice_?.config)return hrNoticeNormalize_(hrNoticeOffice_.config,state.role==="admin");
  const key=hrNoticeKey_();
  if(hrNoticeOwner_===key&&hrNoticeConfig_)return hrNoticeConfig_;
  hrNoticeOwner_=key;hrNoticePaused_=[false,false];
  let raw=null;try{raw=JSON.parse(localStorage.getItem(key)||"null");}catch{}
  hrNoticeConfig_=hrNoticeNormalize_(raw,state.role==="admin");
  return hrNoticeConfig_;
}
function hrNoticeReset_(){
  hrNoticeOwner_="";hrNoticeConfig_=null;hrNoticePaused_=[false,false];hrNoticeOffice_=null;hrNoticeDraftRevision_="";hrNoticeBusy_=false;
  const b=document.getElementById("hrNoticeboard"),d=document.getElementById("hrNoticeDialog");
  if(b){b.hidden=true;b.querySelector("[data-notice-lines]").replaceChildren();}
  if(d){if(d.open)d.close();d.querySelector("[data-notice-fields]").replaceChildren();d.querySelector("[data-notice-preview]").replaceChildren();d.querySelector("[data-notice-status]").textContent="";}
}
function hrNoticeText_(line,rows,sources,admin,today){
  if(line.source==="off")return "";
  if(line.source==="manual"){
    if(line.start||line.end){const day=today||hrRetirementToday_();if(line.start&&day<line.start||line.end&&day>line.end)return "";}
    return line.text.split(/\n+/).map(v=>v.trim()).filter(Boolean).join("  •  ");
  }
  const pending=rows.filter(r=>r.category==="pending");
  const join=items=>items.join("  •  ");
  if(line.source==="summary"){
    if(!sources.employee)return "Pending work: awaiting employee records";
    if(!sources.employee.pendingKey)return "Pending Work column is not configured";
    return join(["Open work: "+pending.length,"Past due: "+pending.filter(r=>r.days!==null&&r.days<0).length,"High priority: "+pending.filter(r=>r.priority==="H").length,"Due today: "+pending.filter(r=>r.days===0).length]);
  }
  if(line.source==="subjects"&&admin){
    if(!sources.employee)return "Pending work: awaiting employee records";
    if(!sources.employee.pendingKey)return "Pending Work column is not configured";
    if(!pending.length)return "No open pending work in loaded records";
    return join(pending.map(r=>(r.days!==null&&r.days<0?"OVERDUE — ":"")+(r.priority==="H"?"HIGH — ":"")+String(r.detail||"").slice(0,350)));
  }
  if(line.source==="attention"){
    const n=Object.values(sources).filter(Boolean).length;
    if(!n)return "Attention: awaiting records";
    return join(["Past due: "+rows.filter(r=>hrAlertMatches_(r,"overdue")).length,"Today: "+rows.filter(r=>hrAlertMatches_(r,"today")).length,"Next 7 days: "+rows.filter(r=>hrAlertMatches_(r,"next7")).length,n+"/3 sources loaded"]);
  }
  return "";
}
function hrNoticeRender_(availableRows){
  const b=document.getElementById("hrNoticeboard");if(!b)return;
  if(!state.token||!state.username||refs.dashboardView.hidden){hrNoticeReset_();return;}
  const c=hrNoticeRead_(),admin=state.role==="admin",sources=hrAlertSession_===state.token?hrAlertSources_:{employee:null,reminder:null,diary:null};
  const rows=hrAlertSession_===state.token?(availableRows||hrAlertRows_()):[];
  const items=c.enabled?c.lines.map((l,index)=>({...l,index,message:hrNoticeText_(l,rows,sources,admin)})).filter(l=>l.message):[];
  b.hidden=!items.length;
  const target=b.querySelector("[data-notice-lines]"),signature=JSON.stringify([items,c.speed]);
  if(target.dataset.signature!==signature||(!target.children.length&&items.length)){
    target.replaceChildren();target.dataset.signature=signature;
    for(const item of items){
      const row=document.createElement("div");row.className="hr-notice-row";row.dataset.noticeLine=String(item.index);row.style.color=item.fg;row.style.backgroundColor=item.bg;row.style.borderInlineStartColor=item.accent;
      const label=document.createElement("strong");label.className="hr-notice-label";label.textContent=({summary:"Pending",subjects:"Work items",attention:"Attention",manual:"Notice"})[item.source];label.style.borderColor=item.accent;
      const viewport=document.createElement("div");viewport.className="hr-notice-viewport";viewport.tabIndex=0;viewport.setAttribute("aria-label",label.textContent+" moving text");
      const track=document.createElement("div");track.className="hr-notice-track";track.style.animationDuration=Math.max(item.speed,Math.ceil(item.message.length/4))+"s";
      const first=document.createElement("span");first.textContent=item.message;
      const copy=first.cloneNode(true);copy.setAttribute("aria-hidden","true");track.append(first,copy);viewport.append(track);
      const pause=document.createElement("button");pause.type="button";pause.dataset.noticePause=String(item.index);pause.title="Pause or resume line "+(item.index+1);row.append(label,viewport,pause);target.append(row);
      if(["summary","subjects","attention"].includes(item.source)){label.tabIndex=0;label.setAttribute("role","button");label.title="Open "+(item.source==="attention"?"Attention Centre":"Pending Work");label.dataset.noticeLink=item.source==="attention"?"hrAttentionButton":"hrWorkButton";}
    }
  }
  for(const row of target.querySelectorAll("[data-notice-line]")){
    const index=Number(row.dataset.noticeLine),paused=hrNoticePaused_[index],pause=row.querySelector("[data-notice-pause]");row.classList.toggle("is-paused",paused);pause.textContent=paused?"▶":"Ⅱ";pause.title=(paused?"Resume":"Pause")+" line "+(index+1);pause.setAttribute("aria-label",(paused?"Resume":"Pause")+" line "+(index+1));pause.setAttribute("aria-pressed",String(paused));
  }
}
function hrNoticeOpen_(){
  if(!state.token||!state.username||refs.dashboardView.hidden||hrNoticeBusy_||hrNoticeOffice_?.config&&state.role!=="admin")return;
  if(isMobileSidebarWidth())closeMobileSidebar();
  hrNoticeDraftRevision_=hrNoticeOffice_?.revision||"";
  hrNoticePopulate_(hrNoticeRead_());
  const d=document.getElementById("hrNoticeDialog");if(!d.open)d.showModal();
}
function hrNoticePopulate_(c){
  const d=document.getElementById("hrNoticeDialog"),f=d.querySelector("form"),admin=state.role==="admin";
  f.elements.enabled.checked=c.enabled;
  const office=Boolean(hrNoticeOffice_&&admin);d.querySelector("[data-notice-scope]").textContent=office?"Office-wide settings · Publish to signed-in users; refresh or sign in again to receive changes.":"Personal settings · this browser only.";
  d.querySelector("[data-notice-unpublish]").hidden=!office||!hrNoticeOffice_.config;
  f.querySelector("button[type=submit]").textContent=office?"Publish office-wide":"Save settings";
  const fields=d.querySelector("[data-notice-fields]");fields.replaceChildren();
  for(const [i,line] of c.lines.entries()){
    const box=document.createElement("fieldset");box.className="hr-notice-fieldset";
    box.innerHTML='<legend>Line '+(i+1)+'</legend><label>Display<select data-source></select></label><label data-manual-label>Manual notices · one per line<textarea data-manual maxlength="600" rows="4" placeholder="General notice only"></textarea><button type="button" data-notice-clear class="soft-btn">Clear all notices on this line</button></label><div class="hr-notice-schedule" data-notice-schedule><label>Show from<input type="date" data-notice-start></label><label>Show through<input type="date" data-notice-end></label></div><label>Line speed<select data-notice-speed><option value="25">Fast</option><option value="45">Normal</option><option value="70">Slow</option></select></label><label>Colour preset<select data-notice-preset><option value="">Custom</option><option value="teal">Teal</option><option value="amber">Amber</option><option value="red">Urgent red</option><option value="blue">Blue</option><option value="dark">Dark</option></select></label><div class="hr-notice-colors"><label>Text<input type="color" data-color="fg"></label><label>Background<input type="color" data-color="bg"></label><label>Accent / highlighter<input type="color" data-color="accent"></label></div>';
    const select=box.querySelector("[data-source]");
    for(const [v,label] of [["off","Hide this line"],["summary","Pending work summary"],...(admin?[["subjects","Pending work subjects"]]:[]),["attention","Deadline summary"],["manual","Manual notice"]])select.add(new Option(label,v));
    select.value=line.source;const manual=box.querySelector("[data-manual]");manual.value=line.text;
    const sync=()=>{box.querySelector("[data-manual-label]").hidden=select.value!=="manual";box.querySelector("[data-notice-schedule]").hidden=select.value!=="manual";};select.addEventListener("change",sync);sync();
    box.querySelector("[data-notice-start]").value=line.start;box.querySelector("[data-notice-end]").value=line.end;box.querySelector("[data-notice-speed]").value=String(line.speed);
    box.querySelector("[data-notice-clear]").addEventListener("click",()=>{if(manual.value&&confirm("Clear all manual notices on this line? Save settings to apply.")){manual.value="";hrNoticePreview_();}});
    box.querySelector("[data-notice-preset]").addEventListener("change",e=>{const colors=({teal:["#173e51","#eaf5f6","#17685d"],amber:["#7d301d","#fff5e7","#a34b16"],red:["#8b2020","#fff0f0","#b91c1c"],blue:["#173e69","#edf5ff","#245ca0"],dark:["#ffffff","#243b53","#67e8f9"]})[e.target.value];if(colors){["fg","bg","accent"].forEach((k,i)=>box.querySelector(`[data-color="${k}"]`).value=colors[i]);hrNoticePreview_();}});
    for(const input of box.querySelectorAll("[data-color]"))input.value=line[input.dataset.color];
    fields.append(box);
  }
  d.querySelector("[data-notice-status]").textContent="";
  hrNoticePreview_();
}
function hrNoticeDraft_(){
  const d=document.getElementById("hrNoticeDialog"),f=d.querySelector("form");
  return hrNoticeNormalize_({enabled:f.elements.enabled.checked,lines:[...d.querySelectorAll("fieldset")].map(box=>({source:box.querySelector("[data-source]").value,text:box.querySelector("[data-manual]").value,start:box.querySelector("[data-notice-start]").value,end:box.querySelector("[data-notice-end]").value,speed:Number(box.querySelector("[data-notice-speed]").value),...Object.fromEntries([...box.querySelectorAll("[data-color]")].map(input=>[input.dataset.color,input.value]))}))},state.role==="admin");
}
function hrNoticePreview_(){
  if(!state.token||refs.dashboardView.hidden)return;
  const d=document.getElementById("hrNoticeDialog"),target=d.querySelector("[data-notice-preview]"),c=hrNoticeDraft_();target.replaceChildren();
  const sources=hrAlertSession_===state.token?hrAlertSources_:{employee:null,reminder:null,diary:null},rows=hrAlertSession_===state.token?hrAlertRows_():[];
  for(const line of c.enabled?c.lines:[]){const message=hrNoticeText_(line,rows,sources,state.role==="admin");if(!message)continue;
    const row=document.createElement("div");row.className="hr-notice-row";row.style.color=line.fg;row.style.backgroundColor=line.bg;row.style.borderInlineStartColor=line.accent;
    const label=document.createElement("strong");label.className="hr-notice-label";label.textContent=({summary:"Pending",subjects:"Work items",attention:"Attention",manual:"Notice"})[line.source];label.style.borderColor=line.accent;
    const content=document.createElement("div");content.className="hr-notice-preview-text";content.textContent=message;row.append(label,content);target.append(row);
  }
  if(!target.children.length){const p=document.createElement("p");p.textContent="Noticeboard hidden or no text entered.";target.append(p);}
}
function hrNoticeInit_(){
  const b=document.getElementById("hrNoticeboard"),d=document.getElementById("hrNoticeDialog"),launch=document.getElementById("hrNoticeSettingsButton");
  if(!b||!d||!launch)return;
  launch.addEventListener("click",hrNoticeOpen_);
  b.addEventListener("click",e=>{if(!state.token)return;const pause=e.target.closest("[data-notice-pause]"),link=e.target.closest("[data-notice-link]");if(pause){const i=Number(pause.dataset.noticePause);if(i===0||i===1){hrNoticePaused_[i]=!hrNoticePaused_[i];hrNoticeRender_();}}else if(link)document.getElementById(link.dataset.noticeLink)?.click();});
  b.addEventListener("keydown",e=>{const link=e.target.closest("[data-notice-link]");if(link&&(e.key==="Enter"||e.key===" ")){e.preventDefault();link.click();}});
  d.querySelector("[data-notice-clear-all]").addEventListener("click",()=>{if(confirm("Clear manual notices from both lines? Save settings to apply.")){d.querySelectorAll("[data-manual]").forEach(el=>el.value="");hrNoticePreview_();}});
  d.querySelector("[data-notice-close]").addEventListener("click",()=>d.close());
  d.querySelector("[data-notice-cancel]").addEventListener("click",()=>d.close());
  d.querySelector("[data-notice-reset]").addEventListener("click",()=>hrNoticePopulate_(hrNoticeNormalize_(null,state.role==="admin")));
  d.querySelector("form").addEventListener("input",hrNoticePreview_);
  d.querySelector("form").addEventListener("change",hrNoticePreview_);
  d.addEventListener("close",()=>{d.querySelector("[data-notice-preview]").replaceChildren();d.querySelector("[data-notice-fields]").replaceChildren();});
  d.querySelector("[data-notice-unpublish]").addEventListener("click",()=>{if(hrNoticeOffice_&&state.role==="admin"&&!hrNoticeBusy_&&confirm("Stop sharing this noticeboard with the office? Personal browser settings will be used instead."))hrNoticePublish_(null);});
  d.addEventListener("cancel",e=>{if(hrNoticeBusy_)e.preventDefault();});
  d.querySelector("form").addEventListener("submit",e=>{
    e.preventDefault();if(!state.token||!state.username||!d.open||refs.dashboardView.hidden||hrNoticeBusy_||hrNoticeOffice_?.config&&state.role!=="admin")return;
    const next=hrNoticeDraft_();
    if(next.lines.some(l=>l.source==="manual"&&l.start&&l.end&&l.start>l.end)){d.querySelector("[data-notice-status]").textContent="A notice start date must not be after its expiry date.";return;}
    if(hrNoticeOffice_&&state.role==="admin"){hrNoticePublish_(next);return;}
    try{localStorage.setItem(hrNoticeKey_(),JSON.stringify(next));}catch{d.querySelector("[data-notice-status]").textContent="Browser storage unavailable; settings not saved.";return;}
    hrNoticeConfig_=next;hrNoticeOwner_=hrNoticeKey_();hrNoticeRender_();d.close();showToast("Noticeboard preferences saved on this browser.");
  });
}
async function hrNoticePublish_(config){
  const d=document.getElementById("hrNoticeDialog"),status=d.querySelector("[data-notice-status]"),token=state.token;
  if(!token||state.role!=="admin"||!hrNoticeOffice_||!d.open||hrNoticeBusy_)return;
  if(hrNoticeDraftRevision_!==hrNoticeOffice_.revision){status.textContent="Settings changed. Close and reopen management before saving.";return;}
  hrNoticeBusy_=true;
  const controls=[...d.querySelectorAll("button,input,textarea,select")].filter(el=>!el.disabled);
  controls.forEach(el=>el.disabled=true);status.textContent="Saving office noticeboard…";
  try{
    const r=await apiRequest("saveHRNoticeboard",{revision:hrNoticeDraftRevision_,config});
    if(token!==state.token)return;
    if(r?.saved!==true||!r.noticeboardOffice||typeof r.noticeboardOffice.revision!=="string"||r.noticeboardOffice.revision===hrNoticeDraftRevision_||config!==null&&!r.noticeboardOffice.config||config===null&&r.noticeboardOffice.config!==null)throw Error("Save not confirmed.");
    hrNoticeOfficeAccept_(r.noticeboardOffice);hrNoticeRender_();d.close();showToast(config===null?"Office sharing stopped.":"Office noticeboard published.");
  }catch(error){
    if(token===state.token)status.textContent="Office save not confirmed. Refresh the dashboard before retrying. "+friendlyError(error);
  }finally{
    controls.forEach(el=>el.disabled=false);
    if(token===state.token)hrNoticeBusy_=false;
  }
}
document.addEventListener("DOMContentLoaded",hrNoticeInit_);


/* Directory reading modes: normal document scroll; fit compact selections, retain
   wide-table horizontal overflow and saved widths as an explicit option. */
function hrDirectoryFitDecision_(choice,count,width){
  if(width<900)return false;
  return choice==="fit"||choice==="auto"&&count<=6;
}
function hrDirectoryLayout_(){
  const select=document.getElementById("hrDirectoryLayoutChoice");
  if(!select||!refs.dashboardView)return;
  const fit=hrDirectoryFitDecision_(select.value,visibleTableColumns().length,window.innerWidth);
  refs.dashboardView.dataset.directoryFit=String(fit);
  const hint=document.getElementById("hrDirectoryLayoutHint");
  if(hint)hint.textContent=fit?"Fit to available width · Scroll page":"Scroll page · Swipe sideways for additional columns";
}
function hrDirectoryLayoutInit_(){
  const choice=document.getElementById("hrDirectoryLayoutChoice");
  if(!choice)return;
  const key="hrDirectoryReadingLayoutV1";
  try{const saved=localStorage.getItem(key);if(["auto","fit","wide"].includes(saved))choice.value=saved;}catch{}
  choice.addEventListener("change",()=>{
    if(!state.token||refs.dashboardView.hidden)return;
    if(state.inlineEditCode||state.headerLabelsDirty){showToast("Finish or cancel the current edit before changing table layout.",true);choice.value=choice.dataset.previous||"auto";return;}
    choice.dataset.previous=choice.value;try{localStorage.setItem(key,choice.value);}catch{}
    renderTable();
  });
  choice.dataset.previous=choice.value;
  window.addEventListener("resize",debounce(()=>{
    if(!state.token||refs.dashboardView.hidden||state.inlineEditCode||state.headerLabelsDirty)return;
    const before=refs.dashboardView.dataset.directoryFit;hrDirectoryLayout_();
    if(before!==refs.dashboardView.dataset.directoryFit)renderTable();
  },150));
}
document.addEventListener("DOMContentLoaded",hrDirectoryLayoutInit_);
