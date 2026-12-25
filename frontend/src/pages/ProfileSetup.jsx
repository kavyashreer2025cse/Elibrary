import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { getMediaUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { BOOK_GENRES, getErrorMessage } from '../utils/format';
import Avatar from '../components/Avatar';
import { UploadIcon } from '../components/Icons';

export default function ProfileSetup() {
  const { user, updateUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [favouriteGenre, setFavouriteGenre] = useState(user?.favouriteGenre || 'Fiction');
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(getMediaUrl(user?.avatar) || '');
  const [bannerFile, setBannerFile] = useState(null);
  const [bannerPreview, setBannerPreview] = useState(getMediaUrl(user?.coverBanner) || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleBannerChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBannerFile(file);
    setBannerPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!fullName.trim()) {
      setError('Full name is required.');
      return;
    }

    const formData = new FormData();
    formData.append('fullName', fullName.trim());
    formData.append('bio', bio.trim());
    formData.append('favouriteGenre', favouriteGenre);
    formData.append('profileSetupComplete', 'true');
    if (avatarFile) formData.append('avatar', avatarFile);
    if (bannerFile) formData.append('coverBanner', bannerFile);

    setSaving(true);
    try {
      const { data } = await api.put('/users/profile', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      updateUser(data.user);
      showToast('Profile saved!', 'success');
      navigate(`/profile/${data.user.username}`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const genreOptions = BOOK_GENRES.filter((g) => g !== 'All');

  return (
    <div className="page-enter" style={{ maxWidth: 680, margin: '0 auto' }}>
      <div className="card" style={{ overflow: 'hidden' }}>
        <div
          style={{
            height: 150,
            background: bannerPreview
              ? `url(${bannerPreview}) center/cover no-repeat`
              : 'var(--brand-gradient)',
            position: 'relative',
          }}
        >
          <label
            className="btn btn-secondary btn-sm btn-pill"
            style={{ position: 'absolute', right: 14, bottom: 14, cursor: 'pointer' }}
          >
            <UploadIcon size={14} />
            Upload Cover
            <input type="file" accept="image/*" hidden onChange={handleBannerChange} />
          </label>
        </div>

        <div style={{ padding: '0 26px 26px' }}>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 16, marginTop: -42, marginBottom: 18 }}>
            <Avatar src={avatarPreview} name={fullName || user?.fullName} size={86} ring />
            <label className="btn btn-soft btn-sm btn-pill" style={{ cursor: 'pointer', marginBottom: 8 }}>
              <UploadIcon size={14} />
              Change Photo
              <input type="file" accept="image/*" hidden onChange={handleAvatarChange} />
            </label>
          </div>

          <h2 style={{ fontSize: '1.35rem', fontWeight: 800, marginBottom: 4 }}>Reader Profile Setup</h2>
          <p className="text-secondary" style={{ fontSize: '0.9rem', marginBottom: 20 }}>
            Tell fellow book lovers what you love to read.
          </p>

          {error && <div className="form-error" style={{ marginBottom: 14 }}>{error}</div>}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
            <div className="form-group">
              <label className="form-label" htmlFor="ps-name">
                Full Name
              </label>
              <input
                id="ps-name"
                type="text"
                className="input"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="ps-genre">
                Favourite Genre
              </label>
              <select
                id="ps-genre"
                className="select"
                value={favouriteGenre}
                onChange={(e) => setFavouriteGenre(e.target.value)}
              >
                {genreOptions.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
                <option value="Fiction">Fiction</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="ps-bio">
                Short Biography ({bio.length}/260)
              </label>
              <textarea
                id="ps-bio"
                className="textarea"
                maxLength={260}
                placeholder="Share your favourite authors, reading habits, or current reading goal..."
                value={bio}
                onChange={(e) => setBio(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
              <button type="button" className="btn btn-secondary" onClick={() => navigate(-1)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving Profile...' : 'Save Profile'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
