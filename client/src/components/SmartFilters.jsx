import React, { useState, useEffect } from 'react';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5000';

export default function SmartFilters({ onFiltersChange, initialFilters = {} }) {
  const [filters, setFilters] = useState({
    classes: [],
    languages: [],
    engagementLevels: [],
    communicationPreferences: [],
    customGroups: [],
    dateRange: '',
    responseStatus: '',
    ...initialFilters
  });

  const [availableOptions, setAvailableOptions] = useState({
    classes: [],
    languages: ['en', 'sw', 'fr'],
    engagementLevels: ['high', 'medium', 'low', 'new'],
    communicationPreferences: ['sms', 'voice', 'both'],
    customGroups: []
  });

  const [previewData, setPreviewData] = useState({
    parentCount: 0,
    estimatedCost: 0,
    breakdown: {}
  });

  // Fetch available filter options
  useEffect(() => {
    const fetchOptions = async () => {
      try {
        const [classesRes, groupsRes] = await Promise.all([
          fetch(`${API_BASE}/api/classes`),
          fetch(`${API_BASE}/api/parents/groups`)
        ]);

        if (classesRes.ok) {
          const classes = await classesRes.json();
          setAvailableOptions(prev => ({
            ...prev,
            classes: classes.map(c => ({ id: c.id, name: c.name }))
          }));
        }

        if (groupsRes.ok) {
          const groups = await groupsRes.json();
          setAvailableOptions(prev => ({
            ...prev,
            customGroups: groups
          }));
        }
      } catch (error) {
        console.error('Failed to fetch filter options:', error);
      }
    };

    fetchOptions();
  }, []);

  // Update preview when filters change
  useEffect(() => {
    const updatePreview = async () => {
      try {
        const response = await fetch(`${API_BASE}/api/parents/filter-preview`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(filters)
        });

        if (response.ok) {
          const preview = await response.json();
          setPreviewData(preview);
        }
      } catch (error) {
        console.error('Failed to fetch preview:', error);
      }
    };

    updatePreview();
    onFiltersChange?.(filters, previewData);
  }, [filters]);

  const handleFilterChange = (filterType, value, isMultiSelect = true) => {
    setFilters(prev => {
      if (isMultiSelect) {
        const currentValues = prev[filterType] || [];
        const newValues = currentValues.includes(value)
          ? currentValues.filter(v => v !== value)
          : [...currentValues, value];
        return { ...prev, [filterType]: newValues };
      } else {
        return { ...prev, [filterType]: value };
      }
    });
  };

  const clearAllFilters = () => {
    setFilters({
      classes: [],
      languages: [],
      engagementLevels: [],
      communicationPreferences: [],
      customGroups: [],
      dateRange: '',
      responseStatus: ''
    });
  };

  const getEngagementLabel = (level) => {
    const labels = {
      high: '🟢 Highly Engaged (responds < 1hr)',
      medium: '🟡 Moderately Engaged (responds < 24hr)',
      low: '🔴 Low Engagement (no response 48hr+)',
      new: '⚪ New Parents (no history)'
    };
    return labels[level] || level;
  };

  const hasActiveFilters = Object.values(filters).some(filter => 
    Array.isArray(filter) ? filter.length > 0 : filter !== ''
  );

  return (
    <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium text-slate-900">Smart Filters</h3>
        {hasActiveFilters && (
          <button
            onClick={clearAllFilters}
            className="text-sm text-red-600 hover:text-red-700 underline"
          >
            Clear All Filters
          </button>
        )}
      </div>

      {/* Filter Preview */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-lg font-semibold text-blue-900">
              {previewData.parentCount} Parents Selected
            </div>
            <div className="text-sm text-blue-700">
              Estimated Cost: KSh {previewData.estimatedCost?.toFixed(2) || '0.00'}
            </div>
          </div>
          <div className="text-right text-sm text-blue-600">
            {previewData.breakdown && Object.entries(previewData.breakdown).map(([key, count]) => (
              <div key={key}>{key}: {count}</div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Class Selection */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Filter by Class
          </label>
          <div className="space-y-2 max-h-32 overflow-y-auto">
            {availableOptions.classes.map(classItem => (
              <label key={classItem.id} className="flex items-center">
                <input
                  type="checkbox"
                  checked={filters.classes.includes(classItem.id)}
                  onChange={() => handleFilterChange('classes', classItem.id)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="ml-2 text-sm text-slate-700">{classItem.name}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Language Preference */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Language Preference
          </label>
          <div className="space-y-2">
            {availableOptions.languages.map(language => (
              <label key={language} className="flex items-center">
                <input
                  type="checkbox"
                  checked={filters.languages.includes(language)}
                  onChange={() => handleFilterChange('languages', language)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="ml-2 text-sm text-slate-700">
                  {language === 'en' ? 'English' : language === 'sw' ? 'Swahili' : 'French'}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Engagement Level */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Engagement Level
          </label>
          <div className="space-y-2">
            {availableOptions.engagementLevels.map(level => (
              <label key={level} className="flex items-center">
                <input
                  type="checkbox"
                  checked={filters.engagementLevels.includes(level)}
                  onChange={() => handleFilterChange('engagementLevels', level)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="ml-2 text-sm text-slate-700">
                  {getEngagementLabel(level)}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Communication Preference */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Communication Preference
          </label>
          <div className="space-y-2">
            {availableOptions.communicationPreferences.map(pref => (
              <label key={pref} className="flex items-center">
                <input
                  type="checkbox"
                  checked={filters.communicationPreferences.includes(pref)}
                  onChange={() => handleFilterChange('communicationPreferences', pref)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="ml-2 text-sm text-slate-700">
                  {pref === 'sms' ? '📱 SMS Only' : pref === 'voice' ? '📞 Voice Preferred' : '📱📞 Both SMS & Voice'}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Response Status */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Recent Response Status
          </label>
          <select
            value={filters.responseStatus}
            onChange={(e) => handleFilterChange('responseStatus', e.target.value, false)}
            className="w-full p-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">All Parents</option>
            <option value="responded">Recently Responded</option>
            <option value="not_responded">Haven't Responded</option>
            <option value="never_responded">Never Responded</option>
          </select>
        </div>

        {/* Date Range */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Message Activity Period
          </label>
          <select
            value={filters.dateRange}
            onChange={(e) => handleFilterChange('dateRange', e.target.value, false)}
            className="w-full p-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">All Time</option>
            <option value="today">Today</option>
            <option value="week">This Week</option>
            <option value="month">This Month</option>
            <option value="3months">Last 3 Months</option>
          </select>
        </div>
      </div>

      {/* Quick Filter Presets */}
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          Quick Presets
        </label>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setFilters({ ...filters, engagementLevels: ['high'] })}
            className="px-3 py-1 text-xs bg-green-100 text-green-800 rounded-full hover:bg-green-200"
          >
            Highly Engaged Parents
          </button>
          <button
            onClick={() => setFilters({ ...filters, engagementLevels: ['low', 'new'] })}
            className="px-3 py-1 text-xs bg-red-100 text-red-800 rounded-full hover:bg-red-200"
          >
            Need More Engagement
          </button>
          <button
            onClick={() => setFilters({ ...filters, communicationPreferences: ['voice'] })}
            className="px-3 py-1 text-xs bg-blue-100 text-blue-800 rounded-full hover:bg-blue-200"
          >
            Voice Call Preferred
          </button>
          <button
            onClick={() => setFilters({ ...filters, responseStatus: 'not_responded' })}
            className="px-3 py-1 text-xs bg-orange-100 text-orange-800 rounded-full hover:bg-orange-200"
          >
            Non-Responders
          </button>
        </div>
      </div>

      {/* Active Filters Display */}
      {hasActiveFilters && (
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Active Filters
          </label>
          <div className="flex flex-wrap gap-2">
            {filters.classes.length > 0 && (
              <span className="inline-flex items-center px-2 py-1 text-xs bg-slate-100 text-slate-800 rounded-md">
                Classes: {filters.classes.length}
                <button 
                  onClick={() => setFilters({ ...filters, classes: [] })}
                  className="ml-1 text-slate-500 hover:text-slate-700"
                >×</button>
              </span>
            )}
            {filters.languages.length > 0 && (
              <span className="inline-flex items-center px-2 py-1 text-xs bg-slate-100 text-slate-800 rounded-md">
                Languages: {filters.languages.length}
                <button 
                  onClick={() => setFilters({ ...filters, languages: [] })}
                  className="ml-1 text-slate-500 hover:text-slate-700"
                >×</button>
              </span>
            )}
            {filters.engagementLevels.length > 0 && (
              <span className="inline-flex items-center px-2 py-1 text-xs bg-slate-100 text-slate-800 rounded-md">
                Engagement: {filters.engagementLevels.length}
                <button 
                  onClick={() => setFilters({ ...filters, engagementLevels: [] })}
                  className="ml-1 text-slate-500 hover:text-slate-700"
                >×</button>
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
