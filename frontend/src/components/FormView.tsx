import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '../redux/store';
import { 
  updateField, 
  saveInteraction, 
  setFieldError, 
  clearErrors,
  InteractionState
} from '../redux/interactionSlice';

export default function FormView() {
  const dispatch = useDispatch<AppDispatch>();
  const interaction = useSelector((state: RootState) => state.interaction.interaction);
  const loadingStates = useSelector((state: RootState) => state.interaction.loadingStates);
  const fieldErrors = useSelector((state: RootState) => state.interaction.fieldErrors);

  // Helper to safely display lists in text fields
  const getListValue = (val: string[] | undefined): string => {
    return val ? val.join(', ') : '';
  };

  // Convert comma-separated string back into array
  const handleListChange = (field: 'medicines_discussed' | 'samples_given', val: string) => {
    const list = val.split(',').map(item => item.trim()).filter(item => item !== '');
    dispatch(updateField({ field, value: list }));
  };

  const handleInputChange = (field: keyof InteractionState, value: string) => {
    dispatch(updateField({ field, value }));
  };

  const validateForm = (): boolean => {
    dispatch(clearErrors());
    let isValid = true;

    if (!interaction.doctor_name || interaction.doctor_name.trim() === '') {
      dispatch(setFieldError({ field: 'doctor_name', error: 'Doctor Name is required.' }));
      isValid = false;
    }
    if (!interaction.hospital_name || interaction.hospital_name.trim() === '') {
      dispatch(setFieldError({ field: 'hospital_name', error: 'Hospital/Clinic is required.' }));
      isValid = false;
    }
    if (!interaction.summary || interaction.summary.trim() === '') {
      dispatch(setFieldError({ field: 'summary', error: 'Summary is required.' }));
      isValid = false;
    }

    return isValid;
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm() || loadingStates.savingInteraction) return;

    // Send the latest Redux interaction object directly to FastAPI
    dispatch(saveInteraction(interaction));
  };

  return (
    <div className="panel-card">
      <div className="panel-header">
        <h2 className="panel-title">
          HCP Interaction Details
          {interaction.id && (
            <span className="id-badge">
              ID: {interaction.id}
            </span>
          )}
        </h2>
        <p className="panel-subtitle">Current interaction details being logged or edited.</p>
      </div>

      <div className="form-container">
        <form onSubmit={handleSave} className="crm-form">
          <div className="form-grid">
            {/* Doctor Name */}
            <div className="form-group">
              <label className="form-label">Doctor Name</label>
              <input
                type="text"
                value={interaction.doctor_name}
                onChange={(e) => handleInputChange('doctor_name', e.target.value)}
                placeholder="Doctor name"
                className="form-control"
              />
              {fieldErrors.doctor_name && (
                <p className="field-error-text">{fieldErrors.doctor_name}</p>
              )}
            </div>

            {/* Hospital Name */}
            <div className="form-group">
              <label className="form-label">Hospital</label>
              <input
                type="text"
                value={interaction.hospital_name}
                onChange={(e) => handleInputChange('hospital_name', e.target.value)}
                placeholder="Hospital/Clinic name"
                className="form-control"
              />
              {fieldErrors.hospital_name && (
                <p className="field-error-text">{fieldErrors.hospital_name}</p>
              )}
            </div>

            {/* Interaction Date */}
            <div className="form-group">
              <label className="form-label">Interaction Date</label>
              <input
                type="text"
                value={interaction.interaction_date}
                onChange={(e) => handleInputChange('interaction_date', e.target.value)}
                placeholder="Interaction Date"
                className="form-control"
              />
              {fieldErrors.interaction_date && (
                <p className="field-error-text">{fieldErrors.interaction_date}</p>
              )}
            </div>

            {/* Follow-up Date */}
            <div className="form-group">
              <label className="form-label">Follow-up Date</label>
              <input
                type="text"
                value={interaction.follow_up_date}
                onChange={(e) => handleInputChange('follow_up_date', e.target.value)}
                placeholder="Follow-up Date"
                className="form-control"
              />
              {fieldErrors.follow_up_date && (
                <p className="field-error-text">{fieldErrors.follow_up_date}</p>
              )}
            </div>

            {/* Medicines Discussed */}
            <div className="form-group">
              <label className="form-label">Medicines Discussed</label>
              <input
                type="text"
                value={getListValue(interaction.medicines_discussed)}
                onChange={(e) => handleListChange('medicines_discussed', e.target.value)}
                placeholder="Comma-separated medicines"
                className="form-control"
              />
            </div>

            {/* Samples Given */}
            <div className="form-group">
              <label className="form-label">Samples Given</label>
              <input
                type="text"
                value={getListValue(interaction.samples_given)}
                onChange={(e) => handleListChange('samples_given', e.target.value)}
                placeholder="Comma-separated samples"
                className="form-control"
              />
            </div>

            {/* Doctor Feedback */}
            <div className="form-group col-span-2">
              <label className="form-label">Doctor Feedback</label>
              <textarea
                value={interaction.doctor_feedback}
                onChange={(e) => handleInputChange('doctor_feedback', e.target.value)}
                placeholder="HCP feedback or special instructions"
                className="form-control"
                rows={3}
              />
            </div>

            {/* Summary */}
            <div className="form-group col-span-2">
              <label className="form-label">Summary</label>
              <textarea
                value={interaction.summary}
                onChange={(e) => handleInputChange('summary', e.target.value)}
                placeholder="Summary of HCP interaction"
                className="form-control"
                rows={3}
              />
              {fieldErrors.summary && (
                <p className="field-error-text">{fieldErrors.summary}</p>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={loadingStates.savingInteraction}
            className="btn-save"
          >
            {loadingStates.savingInteraction ? 'Saving...' : 'Save Interaction'}
          </button>
        </form>
      </div>
    </div>
  );
}
