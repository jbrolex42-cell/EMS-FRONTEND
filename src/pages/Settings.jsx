import { useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import DashboardLayout from '../layouts/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import toast from 'react-hot-toast';
import {
  FiUser,
  FiLock,
  FiActivity,
  FiPhone,
  FiPlus,
  FiTrash2,
  FiX,
  FiCamera,
  FiCheck,
  FiShield,
  FiMapPin,
  FiEye,
  FiEyeOff,
  FiSave,
  FiAlertCircle,
  FiEdit2,
  FiHeart,
  FiUsers,
  FiRefreshCw,
} from 'react-icons/fi';
import { KENYAN_COUNTIES } from '../utils/constants';
import Loader from '../components/Loader';

const tabs = [
  { name: 'Profile', icon: FiUser, description: 'Personal and work details' },
  { name: 'Medical Info', icon: FiHeart, description: 'Health information' },
  { name: 'Emergency Contacts', icon: FiUsers, description: 'People to notify' },
  { name: 'Security', icon: FiShield, description: 'Password and account security' },
];

const certifications = [
  'EMT-Basic',
  'EMT-Intermediate',
  'Advanced EMT',
  'Paramedic',
  'Critical Care Paramedic',
];

const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown'];

const EMPTY_CONTACT = { name: '', phone: '', relationship: '' };

function SectionHeading({ icon: Icon, title, description }) {
  return (
    <div className="mb-6">
      <div className="flex items-center gap-2">
        <div className="w-9 h-9 rounded-xl bg-emergency-red/10 flex items-center justify-center">
          <Icon className="text-emergency-red" size={17} />
        </div>
        <h3 className="text-ems-white font-semibold">{title}</h3>
      </div>
      {description && (
        <p className="text-ems-muted text-sm mt-2">{description}</p>
      )}
    </div>
  );
}

function Field({ label, error, hint, children }) {
  return (
    <div className="min-w-0">
      <label className="text-ems-light text-sm mb-2 block">{label}</label>
      {children}
      {error && (
        <p className="text-red-400 text-xs mt-1.5 flex items-center gap-1">
          <FiAlertCircle size={12} />
          {error}
        </p>
      )}
      {!error && hint && (
        <p className="text-ems-muted text-xs mt-1.5">{hint}</p>
      )}
    </div>
  );
}

function PasswordInput({
  label,
  registration,
  error,
  visible,
  onToggle,
  placeholder = 'Enter password',
}) {
  return (
    <Field label={label} error={error}>
      <div className="relative">
        <input
          {...registration}
          type={visible ? 'text' : 'password'}
          autoComplete="new-password"
          placeholder={placeholder}
          className="ems-input w-full pr-12"
        />
        <button
          type="button"
          onClick={onToggle}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-ems-muted hover:text-white transition-colors"
          aria-label={visible ? 'Hide password' : 'Show password'}
        >
          {visible ? <FiEyeOff size={17} /> : <FiEye size={17} />}
        </button>
      </div>
    </Field>
  );
}

export default function Settings() {
  const { user, refreshUser } = useAuth();

  const [activeTab, setActiveTab] = useState('Profile');
  const [saving, setSaving] = useState(false);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [contacts, setContacts] = useState(user?.emergencyContacts || []);
  const [showAddContact, setShowAddContact] = useState(false);
  const [editingContact, setEditingContact] = useState(null);
  const [contactSaving, setContactSaving] = useState(false);
  const [deletingContact, setDeletingContact] = useState(null);
  const [newContact, setNewContact] = useState(EMPTY_CONTACT);
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });

  const avatarRef = useRef(null);

  // Profile and medical information form
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm({
    defaultValues: {
      firstName: '',
      lastName: '',
      phone: '',
      'address.county': '',
      'address.street': '',
      shaNumber: '',
      idNumber: '',
      bloodGroup: 'Unknown',
      allergies: '',
      medicalConditions: '',
      badgeNumber: '',
      station: '',
      ambulanceUnit: '',
      certification: '',
    },
  });

  // Password form
  const {
    register: regPass,
    handleSubmit: handlePassSubmit,
    watch,
    formState: { errors: passErrors },
    reset: resetPass,
  } = useForm();

  const newPassword = watch('newPassword') || '';

  // Keep forms in sync when the authenticated user loads or refreshes.
  useEffect(() => {
    if (!user) return;

    reset({
      firstName: user.firstName || '',
      lastName: user.lastName || '',
      phone: user.phone || '',
      'address.county': user.address?.county || '',
      'address.street': user.address?.street || '',
      shaNumber: user.shaNumber || '',
      idNumber: user.idNumber || '',
      bloodGroup: user.bloodGroup || 'Unknown',
      allergies: Array.isArray(user.allergies)
        ? user.allergies.join(', ')
        : user.allergies || '',
      medicalConditions: Array.isArray(user.medicalConditions)
        ? user.medicalConditions.join(', ')
        : user.medicalConditions || '',
      badgeNumber: user.badgeNumber || '',
      station: user.station || '',
      ambulanceUnit: user.ambulanceUnit || '',
      certification: user.certification || '',
    });

    setContacts(user.emergencyContacts || []);
  }, [user, reset]);

  const initials = `${user?.firstName?.[0] || ''}${user?.lastName?.[0] || ''}`
    .toUpperCase();

  const passwordChecks = useMemo(() => [
    { label: 'At least 8 characters', valid: newPassword.length >= 8 },
    { label: 'One uppercase letter', valid: /[A-Z]/.test(newPassword) },
    { label: 'One lowercase letter', valid: /[a-z]/.test(newPassword) },
    { label: 'One number', valid: /\d/.test(newPassword) },
    { label: 'One special character', valid: /[^A-Za-z0-9]/.test(newPassword) },
  ], [newPassword]);

  const passwordStrength = passwordChecks.filter(check => check.valid).length;

  // --------------------------------------------------
  // Profile photo
  // --------------------------------------------------

  const handleAvatarChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];

    if (!allowedTypes.includes(file.type)) {
      toast.error('Only JPG, PNG or WebP images are allowed');
      event.target.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be under 5MB');
      event.target.value = '';
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    setAvatarUploading(true);

    try {
      const { data: res } = await api.post('/uploads/avatar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      await api.put('/users/profile', { avatarUrl: res.url });
      await refreshUser();

      toast.success('Profile photo updated successfully');
    } catch (err) {
      toast.error(
        err.response?.data?.message || 'Failed to upload profile photo'
      );
    } finally {
      setAvatarUploading(false);
      if (avatarRef.current) avatarRef.current.value = '';
    }
  };

  // --------------------------------------------------
  // Profile and medical information
  // --------------------------------------------------

  const onProfileSave = async (data) => {
    setSaving(true);

    try {
      await api.put('/users/profile', data);
      await refreshUser();
      toast.success('Profile updated successfully');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  // --------------------------------------------------
  // Emergency contacts
  // --------------------------------------------------

  const resetContactForm = () => {
    setNewContact(EMPTY_CONTACT);
    setShowAddContact(false);
    setEditingContact(null);
  };

  const saveContact = async () => {
    const name = newContact.name.trim();
    const phone = newContact.phone.trim();
    const relationship = newContact.relationship.trim();

    if (!name || !phone) {
      toast.error('Contact name and phone number are required');
      return;
    }

    if (!/^[+]?[\d\s()-]{7,20}$/.test(phone)) {
      toast.error('Please enter a valid phone number');
      return;
    }

    const duplicate = contacts.some((contact, index) => {
      if (editingContact === index) return false;
      return contact.phone?.replace(/\s/g, '') === phone.replace(/\s/g, '');
    });

    if (duplicate) {
      toast.error('This phone number is already in your contacts');
      return;
    }

    setContactSaving(true);

    try {
      let updated;

      if (editingContact !== null) {
        updated = contacts.map((contact, index) =>
          index === editingContact
            ? { name, phone, relationship }
            : contact
        );
      } else {
        updated = [...contacts, { name, phone, relationship }];
      }

      await api.put('/users/profile', { emergencyContacts: updated });
      await refreshUser();

      setContacts(updated);
      resetContactForm();

      toast.success(
        editingContact !== null ? 'Contact updated' : 'Contact added'
      );
    } catch (err) {
      toast.error(
        err.response?.data?.message || 'Failed to save emergency contact'
      );
    } finally {
      setContactSaving(false);
    }
  };

  const startEditingContact = (contact, index) => {
    setNewContact({
      name: contact.name || '',
      phone: contact.phone || '',
      relationship: contact.relationship || '',
    });
    setEditingContact(index);
    setShowAddContact(true);
  };

  const handleDeleteContact = async (index) => {
    const contact = contacts[index];

    if (!window.confirm(`Remove ${contact?.name || 'this contact'}?`)) {
      return;
    }

    setDeletingContact(index);

    try {
      const updated = contacts.filter((_, i) => i !== index);

      await api.put('/users/profile', { emergencyContacts: updated });
      await refreshUser();

      setContacts(updated);
      toast.success('Emergency contact removed');
    } catch (err) {
      toast.error(
        err.response?.data?.message || 'Failed to remove contact'
      );
    } finally {
      setDeletingContact(null);
    }
  };

  // --------------------------------------------------
  // Password
  // --------------------------------------------------

  const onPasswordChange = async (data) => {
    if (data.newPassword !== data.confirmPassword) {
      toast.error('Your new passwords do not match');
      return;
    }

    setSaving(true);

    try {
      await api.put('/users/password', {
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
      });

      toast.success('Password changed successfully');
      resetPass();
      setShowPasswords({ current: false, new: false, confirm: false });
    } catch (err) {
      toast.error(
        err.response?.data?.message || 'Failed to change password'
      );
    } finally {
      setSaving(false);
    }
  };

  const togglePassword = (field) => {
    setShowPasswords(previous => ({
      ...previous,
      [field]: !previous[field],
    }));
  };

  const renderSaveButton = (label) => (
    <button
      type="submit"
      disabled={saving}
      className="btn-emergency py-3 px-6 flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
    >
      {saving ? (
        <>
          <Loader size="sm" />
          Saving...
        </>
      ) : (
        <>
          <FiSave size={16} />
          {label}
        </>
      )}
    </button>
  );

  return (
    <DashboardLayout title="Settings">
      <div className="max-w-5xl mx-auto space-y-6">

        {/* Page introduction */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-ems-white">
              Account Settings
            </h2>
            <p className="text-ems-muted text-sm mt-1">
              Manage your personal information, medical profile and account security.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs text-ems-muted bg-ems-dark border border-ems-border rounded-xl px-3 py-2 w-fit">
            <FiShield className="text-green-400" size={15} />
            Your account information is protected
          </div>
        </div>

        {/* Navigation tabs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
          {tabs.map(({ name, icon: Icon, description }) => {
            const active = activeTab === name;

            return (
              <button
                key={name}
                type="button"
                onClick={() => setActiveTab(name)}
                aria-current={active ? 'page' : undefined}
                className={`text-left p-3 sm:p-4 rounded-xl border transition-all ${
                  active
                    ? 'bg-emergency-red/10 border-emergency-red/50'
                    : 'bg-ems-dark border-ems-border hover:border-ems-muted'
                }`}
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <Icon
                    size={17}
                    className={active ? 'text-emergency-red' : 'text-ems-muted'}
                  />
                  <span className={`text-sm font-semibold ${
                    active ? 'text-ems-white' : 'text-ems-light'
                  }`}>
                    {name}
                  </span>
                </div>
                <p className="text-ems-muted text-xs hidden sm:block">
                  {description}
                </p>
              </button>
            );
          })}
        </div>

        {/* PROFILE */}
        {activeTab === 'Profile' && (
          <form
            onSubmit={handleSubmit(onProfileSave)}
            className="max-w-3xl space-y-5"
          >
            {/* Avatar */}
            <div className="ems-card">
              <div className="flex flex-col sm:flex-row sm:items-center gap-5">
                <div className="relative w-fit">
                  <div className="w-24 h-24 rounded-2xl overflow-hidden border-2 border-ems-border bg-ems-dark flex items-center justify-center">
                    {user?.avatarUrl ? (
                      <img
                        src={user.avatarUrl}
                        alt="Profile"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-ems-white text-3xl font-bold">
                        {initials || <FiUser />}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => avatarRef.current?.click()}
                    disabled={avatarUploading}
                    title="Change profile photo"
                    className="absolute -bottom-2 -right-2 w-9 h-9 rounded-xl bg-emergency-red border-2 border-ems-dark flex items-center justify-center text-white hover:bg-emergency-red/90 disabled:opacity-60"
                  >
                    {avatarUploading ? (
                      <Loader size="xs" />
                    ) : (
                      <FiCamera size={15} />
                    )}
                  </button>

                  <input
                    ref={avatarRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleAvatarChange}
                    className="hidden"
                  />
                </div>

                <div className="flex-1">
                  <h3 className="text-ems-white font-semibold text-lg">
                    {user?.firstName} {user?.lastName}
                  </h3>
                  <p className="text-ems-muted text-sm">{user?.email}</p>

                  <button
                    type="button"
                    onClick={() => avatarRef.current?.click()}
                    disabled={avatarUploading}
                    className="text-emergency-red text-sm font-medium mt-3 hover:underline disabled:opacity-50"
                  >
                    {avatarUploading ? 'Uploading photo...' : 'Change profile photo'}
                  </button>

                  <p className="text-ems-muted text-xs mt-1">
                    JPG, PNG or WebP. Maximum file size: 5MB.
                  </p>
                </div>
              </div>
            </div>

            {/* Personal details */}
            <div className="ems-card">
              <SectionHeading
                icon={FiUser}
                title="Personal Information"
                description="Keep your contact and identification information up to date."
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="First Name" error={errors.firstName?.message}>
                  <input
                    {...register('firstName', {
                      required: 'First name is required',
                      minLength: {
                        value: 2,
                        message: 'Enter at least 2 characters',
                      },
                    })}
                    className="ems-input w-full"
                    placeholder="First name"
                  />
                </Field>

                <Field label="Last Name" error={errors.lastName?.message}>
                  <input
                    {...register('lastName', {
                      required: 'Last name is required',
                      minLength: {
                        value: 2,
                        message: 'Enter at least 2 characters',
                      },
                    })}
                    className="ems-input w-full"
                    placeholder="Last name"
                  />
                </Field>

                <Field
                  label="Phone Number"
                  error={errors.phone?.message}
                  hint="Include your country code where applicable."
                >
                  <input
                    {...register('phone', {
                      pattern: {
                        value: /^[+]?[\d\s()-]{7,20}$/,
                        message: 'Enter a valid phone number',
                      },
                    })}
                    type="tel"
                    className="ems-input w-full"
                    placeholder="+254 7XX XXX XXX"
                  />
                </Field>

                <Field label="National ID">
                  <input
                    {...register('idNumber')}
                    className="ems-input w-full"
                    placeholder="National ID number"
                  />
                </Field>

                <Field label="SHA Number" hint="Used for your SHA identification where applicable.">
                  <input
                    {...register('shaNumber')}
                    className="ems-input w-full"
                    placeholder="Enter SHA number"
                  />
                </Field>

                <Field label="County">
                  <select
                    {...register('address.county')}
                    className="ems-input w-full"
                  >
                    <option value="">Select county</option>
                    {KENYAN_COUNTIES.map(county => (
                      <option key={county} value={county}>
                        {county}
                      </option>
                    ))}
                  </select>
                </Field>

                <div className="sm:col-span-2">
                  <Field label="Street / Physical Address">
                    <input
                      {...register('address.street')}
                      className="ems-input w-full"
                      placeholder="Estate, street or area"
                    />
                  </Field>
                </div>
              </div>
            </div>

            {/* Work details */}
            <div className="ems-card">
              <SectionHeading
                icon={FiActivity}
                title="Professional Information"
                description="Work details for your EMS profile."
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Badge Number">
                  <input
                    {...register('badgeNumber')}
                    className="ems-input w-full"
                    placeholder="e.g. EMT-1042"
                  />
                </Field>

                <Field label="Station">
                  <input
                    {...register('station')}
                    className="ems-input w-full"
                    placeholder="e.g. Station 5"
                  />
                </Field>

                <Field label="Ambulance Unit">
                  <input
                    {...register('ambulanceUnit')}
                    className="ems-input w-full"
                    placeholder="e.g. Ambulance 12"
                  />
                </Field>

                <Field label="Certification">
                  <select
                    {...register('certification')}
                    className="ems-input w-full"
                  >
                    <option value="">Select certification</option>
                    {certifications.map(certification => (
                      <option key={certification} value={certification}>
                        {certification}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              {renderSaveButton('Save Profile')}
              {isDirty && (
                <p className="text-amber-400 text-xs flex items-center gap-1">
                  <FiAlertCircle size={13} />
                  You have unsaved changes
                </p>
              )}
            </div>
          </form>
        )}

        {/* MEDICAL INFORMATION */}
        {activeTab === 'Medical Info' && (
          <form
            onSubmit={handleSubmit(onProfileSave)}
            className="max-w-3xl space-y-5"
          >
            <div className="ems-card">
              <SectionHeading
                icon={FiHeart}
                title="Medical Profile"
                description="Accurate medical information can help responders make informed decisions during an emergency."
              />

              <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 mb-6 flex items-start gap-2">
                <FiAlertCircle className="text-amber-400 mt-0.5 flex-shrink-0" size={16} />
                <p className="text-ems-light text-xs leading-relaxed">
                  Keep this information accurate and up to date. Only share information
                  that is relevant to your emergency care.
                </p>
              </div>

              <div className="space-y-5">
                <Field label="Blood Group">
                  <select
                    {...register('bloodGroup')}
                    className="ems-input w-full"
                  >
                    {bloodGroups.map(group => (
                      <option key={group} value={group}>
                        {group}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field
                  label="Known Allergies"
                  hint="Separate multiple entries with commas."
                >
                  <textarea
                    {...register('allergies')}
                    rows={3}
                    className="ems-input w-full resize-y"
                    placeholder="e.g. Penicillin, Sulfa drugs, peanuts"
                  />
                </Field>

                <Field
                  label="Medical Conditions"
                  hint="Separate multiple entries with commas."
                >
                  <textarea
                    {...register('medicalConditions')}
                    rows={3}
                    className="ems-input w-full resize-y"
                    placeholder="e.g. Diabetes Type 2, Hypertension, Asthma"
                  />
                </Field>
              </div>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              {renderSaveButton('Save Medical Information')}
            </div>
          </form>
        )}

        {/* EMERGENCY CONTACTS */}
        {activeTab === 'Emergency Contacts' && (
          <div className="max-w-3xl space-y-5">
            <div className="ems-card">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-6">
                <SectionHeading
                  icon={FiPhone}
                  title="Emergency Contacts"
                  description="People who may be contacted when you trigger an emergency."
                />

                {!showAddContact && (
                  <button
                    type="button"
                    onClick={() => {
                      setNewContact(EMPTY_CONTACT);
                      setEditingContact(null);
                      setShowAddContact(true);
                    }}
                    className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emergency-red text-white text-sm font-medium hover:bg-emergency-red/90 transition-colors"
                  >
                    <FiPlus size={16} />
                    Add Contact
                  </button>
                )}
              </div>

              {/* Contact count */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-ems-dark border border-ems-border mb-5">
                <div className="flex items-center gap-2">
                  <FiUsers className="text-emergency-red" size={17} />
                  <span className="text-ems-light text-sm">
                    Saved emergency contacts
                  </span>
                </div>
                <span className="text-ems-white font-semibold text-sm">
                  {contacts.length}
                </span>
              </div>

              {/* Contact list */}
              {contacts.length === 0 ? (
                <div className="text-center py-10 border border-dashed border-ems-border rounded-xl">
                  <div className="w-12 h-12 mx-auto rounded-full bg-ems-dark flex items-center justify-center mb-3">
                    <FiPhone size={20} className="text-ems-muted" />
                  </div>
                  <p className="text-ems-white font-medium text-sm">
                    No emergency contacts yet
                  </p>
                  <p className="text-ems-muted text-xs mt-1">
                    Add someone you trust to your emergency contact list.
                  </p>
                  {!showAddContact && (
                    <button
                      type="button"
                      onClick={() => setShowAddContact(true)}
                      className="text-emergency-red text-sm mt-4 hover:underline"
                    >
                      Add your first contact
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  {contacts.map((contact, index) => (
                    <div
                      key={`${contact.phone}-${index}`}
                      className="flex items-center gap-3 p-3 sm:p-4 bg-ems-dark border border-ems-border rounded-xl"
                    >
                      <div className="w-10 h-10 rounded-xl bg-emergency-red/10 flex items-center justify-center flex-shrink-0">
                        <FiUser className="text-emergency-red" size={17} />
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className="text-ems-white text-sm font-semibold truncate">
                          {contact.name}
                        </p>
                        <p className="text-ems-muted text-xs mt-1">
                          {contact.phone}
                          {contact.relationship && ` · ${contact.relationship}`}
                        </p>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => startEditingContact(contact, index)}
                          title="Edit contact"
                          className="w-9 h-9 rounded-lg flex items-center justify-center text-ems-muted hover:text-white hover:bg-ems-border transition-colors"
                        >
                          <FiEdit2 size={15} />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteContact(index)}
                          disabled={deletingContact === index}
                          title="Remove contact"
                          className="w-9 h-9 rounded-lg flex items-center justify-center text-ems-muted hover:text-red-400 hover:bg-red-500/10 transition-colors disabled:opacity-50"
                        >
                          {deletingContact === index ? (
                            <Loader size="xs" />
                          ) : (
                            <FiTrash2 size={15} />
                          )}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Add / edit form */}
              {showAddContact && (
                <div className="mt-6 p-4 sm:p-5 rounded-xl border border-ems-border bg-ems-dark space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-ems-white font-semibold text-sm">
                        {editingContact !== null ? 'Edit Contact' : 'New Emergency Contact'}
                      </h4>
                      <p className="text-ems-muted text-xs mt-1">
                        Fields marked with * are required.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={resetContactForm}
                      className="w-8 h-8 flex items-center justify-center rounded-lg text-ems-muted hover:text-white hover:bg-ems-border"
                      aria-label="Close contact form"
                    >
                      <FiX size={17} />
                    </button>
                  </div>

                  <Field label="Full Name *">
                    <input
                      value={newContact.name}
                      onChange={event =>
                        setNewContact(previous => ({
                          ...previous,
                          name: event.target.value,
                        }))
                      }
                      className="ems-input w-full"
                      placeholder="Enter full name"
                      maxLength={100}
                    />
                  </Field>

                  <Field label="Phone Number *">
                    <input
                      value={newContact.phone}
                      onChange={event =>
                        setNewContact(previous => ({
                          ...previous,
                          phone: event.target.value,
                        }))
                      }
                      type="tel"
                      className="ems-input w-full"
                      placeholder="+254 7XX XXX XXX"
                      maxLength={20}
                    />
                  </Field>

                  <Field label="Relationship">
                    <input
                      value={newContact.relationship}
                      onChange={event =>
                        setNewContact(previous => ({
                          ...previous,
                          relationship: event.target.value,
                        }))
                      }
                      className="ems-input w-full"
                      placeholder="e.g. Spouse, Parent, Sibling"
                      maxLength={50}
                    />
                  </Field>

                  <div className="flex flex-col sm:flex-row gap-2 pt-1">
                    <button
                      type="button"
                      onClick={saveContact}
                      disabled={contactSaving}
                      className="flex-1 py-3 rounded-xl bg-emergency-red hover:bg-emergency-red/90 text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
                    >
                      {contactSaving ? (
                        <Loader size="sm" />
                      ) : (
                        <>
                          <FiCheck size={16} />
                          {editingContact !== null ? 'Update Contact' : 'Save Contact'}
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={resetContactForm}
                      disabled={contactSaving}
                      className="px-5 py-3 rounded-xl border border-ems-border text-ems-muted hover:text-white text-sm transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-start gap-2 p-4 rounded-xl bg-ems-dark border border-ems-border">
              <FiShield className="text-ems-muted mt-0.5 flex-shrink-0" size={16} />
              <p className="text-ems-muted text-xs leading-relaxed">
                Make sure your emergency contacts know they have been listed.
                Keep their phone numbers current so they can be reached when needed.
              </p>
            </div>
          </div>
        )}

        {/* SECURITY */}
        {activeTab === 'Security' && (
          <form
            onSubmit={handlePassSubmit(onPasswordChange)}
            className="max-w-2xl space-y-5"
          >
            <div className="ems-card">
              <SectionHeading
                icon={FiLock}
                title="Change Password"
                description="Choose a strong password that you do not use on other websites."
              />

              <div className="space-y-5">
                <PasswordInput
                  label="Current Password"
                  placeholder="Enter your current password"
                  visible={showPasswords.current}
                  onToggle={() => togglePassword('current')}
                  error={passErrors.currentPassword?.message}
                  registration={regPass('currentPassword', {
                    required: 'Current password is required',
                  })}
                />

                <PasswordInput
                  label="New Password"
                  placeholder="Create a new password"
                  visible={showPasswords.new}
                  onToggle={() => togglePassword('new')}
                  error={passErrors.newPassword?.message}
                  registration={regPass('newPassword', {
                    required: 'New password is required',
                    minLength: {
                      value: 8,
                      message: 'Password must be at least 8 characters',
                    },
                    validate: value =>
                      /[A-Z]/.test(value) &&
                      /[a-z]/.test(value) &&
                      /\d/.test(value) &&
                      /[^A-Za-z0-9]/.test(value) ||
                      'Include uppercase, lowercase, number and special character',
                  })}
                />

                {/* Password strength */}
                {newPassword.length > 0 && (
                  <div className="p-4 rounded-xl bg-ems-dark border border-ems-border">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-ems-light text-xs font-medium">
                        Password strength
                      </span>
                      <span className={`text-xs font-semibold ${
                        passwordStrength < 3
                          ? 'text-red-400'
                          : passwordStrength < 5
                            ? 'text-amber-400'
                            : 'text-green-400'
                      }`}>
                        {passwordStrength <= 2
                          ? 'Weak'
                          : passwordStrength <= 4
                            ? 'Moderate'
                            : 'Strong'}
                      </span>
                    </div>

                    <div className="flex gap-1.5 mb-4">
                      {passwordChecks.map((check, index) => (
                        <div
                          key={check.label}
                          className={`h-1.5 flex-1 rounded-full ${
                            index < passwordStrength
                              ? passwordStrength < 3
                                ? 'bg-red-400'
                                : passwordStrength < 5
                                  ? 'bg-amber-400'
                                  : 'bg-green-400'
                              : 'bg-ems-border'
                          }`}
                        />
                      ))}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {passwordChecks.map(check => (
                        <div
                          key={check.label}
                          className="flex items-center gap-2 text-xs"
                        >
                          {check.valid ? (
                            <FiCheck className="text-green-400" size={14} />
                          ) : (
                            <FiX className="text-ems-muted" size={14} />
                          )}
                          <span className={
                            check.valid ? 'text-green-400' : 'text-ems-muted'
                          }>
                            {check.label}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <PasswordInput
                  label="Confirm New Password"
                  placeholder="Re-enter your new password"
                  visible={showPasswords.confirm}
                  onToggle={() => togglePassword('confirm')}
                  error={passErrors.confirmPassword?.message}
                  registration={regPass('confirmPassword', {
                    required: 'Please confirm your new password',
                    validate: value =>
                      value === newPassword || 'Passwords do not match',
                  })}
                />
              </div>
            </div>

            <div className="flex items-start gap-2 p-4 rounded-xl bg-ems-dark border border-ems-border">
              <FiShield className="text-green-400 mt-0.5 flex-shrink-0" size={16} />
              <p className="text-ems-muted text-xs leading-relaxed">
                Never share your password with anyone. EMS staff will never
                need to ask you for your account password.
              </p>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="btn-emergency py-3 px-6 flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {saving ? (
                <>
                  <Loader size="sm" />
                  Updating Password...
                </>
              ) : (
                <>
                  <FiLock size={16} />
                  Change Password
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </DashboardLayout>
  );
}