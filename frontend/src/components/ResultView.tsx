import React from 'react';
import { useSelector } from 'react-redux';
import { RootState } from '../redux/store';

export default function ResultView() {
  const interaction = useSelector((state: RootState) => state.interaction.interaction);
  const loadingStates = useSelector((state: RootState) => state.interaction.loadingStates);
  const apiError = useSelector((state: RootState) => state.interaction.apiError);
  const status = useSelector((state: RootState) => state.interaction.status);

  // 1. Loading States
  if (loadingStates.aiProcessing) {
    return (
      <div className="flex flex-col items-center justify-center py-10 space-y-4 bg-slate-900/40 border border-slate-700/30 rounded-2xl p-6">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-500"></div>
        <p className="text-gray-400 font-semibold text-sm animate-pulse">AI Processing...</p>
      </div>
    );
  }

  if (loadingStates.savingInteraction) {
    return (
      <div className="flex flex-col items-center justify-center py-10 space-y-4 bg-slate-900/40 border border-slate-700/30 rounded-2xl p-6">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-500"></div>
        <p className="text-gray-400 font-semibold text-sm animate-pulse">Saving Interaction...</p>
      </div>
    );
  }

  // 2. Error Display
  if (apiError) {
    return (
      <div className="bg-red-950/20 border border-red-500/40 rounded-xl p-4 text-red-200 text-sm shadow-md animate-fade-in">
        <div className="flex items-center space-x-2 mb-1">
          <span>⚠️</span>
          <span className="font-bold text-red-400">Communication Error</span>
        </div>
        <p className="text-xs">{apiError}</p>
      </div>
    );
  }

  // 3. Success State
  const hasData = Object.keys(interaction).some(key => {
    const val = interaction[key as keyof typeof interaction];
    return Array.isArray(val) ? val.length > 0 : !!val;
  });

  return (
    <div className="space-y-6 animate-fade-in">
      {status === 'succeeded' && (
        <div className="bg-emerald-950/20 border border-emerald-500/40 rounded-xl p-4 text-emerald-300 flex items-center space-x-2 shadow-md">
          <span>✅</span>
          <p className="text-xs font-semibold">Interaction successfully saved to database!</p>
        </div>
      )}

      {hasData ? (
        <div className="bg-slate-900/60 border border-slate-700/50 rounded-2xl p-6 shadow-xl backdrop-blur-md space-y-4">
          <h3 className="text-md font-bold text-white flex items-center space-x-2 border-b border-slate-800 pb-3">
            <span>📊</span>
            <span>Structured Output Preview</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {interaction.doctor_name && (
              <div className="bg-slate-800/40 p-3 rounded-lg border border-slate-700/30">
                <span className="text-slate-400 block font-semibold uppercase tracking-wider mb-1">Doctor Name</span>
                <span className="text-white font-medium">{interaction.doctor_name}</span>
              </div>
            )}

            {interaction.hospital_name && (
              <div className="bg-slate-800/40 p-3 rounded-lg border border-slate-700/30">
                <span className="text-slate-400 block font-semibold uppercase tracking-wider mb-1">Hospital / Clinic</span>
                <span className="text-white font-medium">{interaction.hospital_name}</span>
              </div>
            )}

            {interaction.medicines_discussed.length > 0 && (
              <div className="bg-slate-800/40 p-3 rounded-lg border border-slate-700/30">
                <span className="text-slate-400 block font-semibold uppercase tracking-wider mb-1">Medicines Discussed</span>
                <span className="text-white font-medium">{interaction.medicines_discussed.join(', ')}</span>
              </div>
            )}

            {interaction.samples_given.length > 0 && (
              <div className="bg-slate-800/40 p-3 rounded-lg border border-slate-700/30">
                <span className="text-slate-400 block font-semibold uppercase tracking-wider mb-1">Samples Given</span>
                <span className="text-white font-medium">{interaction.samples_given.join(', ')}</span>
              </div>
            )}

            {interaction.follow_up_date && (
              <div className="bg-slate-800/40 p-3 rounded-lg border border-slate-700/30">
                <span className="text-slate-400 block font-semibold uppercase tracking-wider mb-1">Follow-up Date</span>
                <span className="text-indigo-400 font-medium">{interaction.follow_up_date}</span>
              </div>
            )}

            {interaction.doctor_feedback && (
              <div className="md:col-span-2 bg-slate-800/40 p-3 rounded-lg border border-slate-700/30">
                <span className="text-slate-400 block font-semibold uppercase tracking-wider mb-1">Feedback</span>
                <span className="text-white font-medium">{interaction.doctor_feedback}</span>
              </div>
            )}

            {interaction.summary && (
              <div className="md:col-span-2 bg-slate-800/40 p-3 rounded-lg border border-slate-700/30">
                <span className="text-slate-400 block font-semibold uppercase tracking-wider mb-1">Interaction Summary</span>
                <span className="text-white font-medium leading-relaxed">{interaction.summary}</span>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="bg-slate-900/30 border border-slate-800 border-dashed rounded-2xl p-8 text-center text-slate-500">
          <p className="text-sm">No structured data extracted yet.</p>
          <p className="text-xs mt-1">Submit interaction via chat or form to view structured output.</p>
        </div>
      )}
    </div>
  );
}
