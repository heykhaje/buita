import React, { useState } from 'react';
import { BookOpen, Edit2, Plus, Trash2 } from 'lucide-react';
import { AuthSession, Course, Profile } from '../types/attendify';
import { createCourse, deleteCourse, updateCourse } from '../services/attendifyService';
import { handleDatabaseError } from '../utils/errorHandler';

interface CoursesViewProps {
  session: AuthSession;
  courses: Course[];
  profiles: Profile[];
  onRefreshCourses: () => Promise<void>;
}

export const CoursesView: React.FC<CoursesViewProps> = ({
  session,
  courses,
  profiles,
  onRefreshCourses
}) => {
  const canManage = session.role === 'admin' || session.role === 'lecturer';
  const lecturers = profiles.filter((p) => p.role === 'lecturer' || p.role === 'admin');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<Course | null>(null);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [lecturerId, setLecturerId] = useState<string>('');
  const [className, setClassName] = useState('01TPLP001');
  const [semester, setSemester] = useState(3);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const openAdd = () => {
    setEditing(null);
    setCode('');
    setName('');
    setLecturerId(lecturers[0]?.id ?? '');
    setClassName('01TPLP001');
    setSemester(3);
    setErrorMsg(null);
    setIsModalOpen(true);
  };

  const openEdit = (course: Course) => {
    setEditing(course);
    setCode(course.course_code);
    setName(course.course_name);
    setLecturerId(course.lecturer_id ?? '');
    setClassName(course.class_name);
    setSemester(course.semester);
    setErrorMsg(null);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsBusy(true);
    try {
      if (editing) {
        await updateCourse(editing.id, {
          course_code: code,
          course_name: name,
          lecturer_id: lecturerId || null,
          class_name: className,
          semester
        });
      } else {
        await createCourse({
          course_code: code,
          course_name: name,
          lecturer_id: lecturerId || null,
          class_name: className,
          semester
        });
      }
      await onRefreshCourses();
      setIsModalOpen(false);
    } catch (err) {
      setErrorMsg(handleDatabaseError(err, 'menyimpan mata kuliah'));
    } finally {
      setIsBusy(false);
    }
  };

  const handleDelete = async (course: Course) => {
    if (!window.confirm(`Hapus mata kuliah ${course.course_name} (${course.course_code})?`)) {
      return;
    }
    try {
      await deleteCourse(course.id);
      await onRefreshCourses();
    } catch (err) {
      alert(handleDatabaseError(err, 'menghapus mata kuliah'));
    }
  };

  return (
    <div className="space-y-6">
      <section className="stock p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-ink">Manajemen Mata Kuliah</h1>
          <p className="text-sm text-muted mt-0.5">
            Daftar mata kuliah, kelas perkuliahan, semester, dan dosen pengampu.
          </p>
        </div>
        {canManage && (
          <button type="button" onClick={openAdd} className="btn btn--ink">
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Tambah Mata Kuliah</span>
          </button>
        )}
      </section>

      <section className="stock p-0 overflow-hidden">
        {courses.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <BookOpen className="w-8 h-8 mx-auto text-muted" aria-hidden="true" />
            <p className="text-sm font-medium text-ink">Belum ada mata kuliah</p>
            <p className="text-xs text-muted">Tambahkan mata kuliah untuk mulai membuat sesi absensi.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>Kode</th>
                  <th>Nama Mata Kuliah</th>
                  <th>Dosen Pengampu</th>
                  <th>Kelas</th>
                  <th>Semester</th>
                  {canManage && <th className="text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody>
                {courses.map((course) => {
                  const lecturer = profiles.find((p) => p.id === course.lecturer_id);
                  return (
                    <tr key={course.id}>
                      <td className="fig font-mono font-medium">{course.course_code}</td>
                      <td className="font-semibold text-ink">{course.course_name}</td>
                      <td className="text-xs text-ink-2">
                        {lecturer?.full_name ?? 'Belum ditugaskan'}
                      </td>
                      <td className="fig text-xs">{course.class_name}</td>
                      <td className="fig text-xs">Semester {course.semester}</td>
                      {canManage && (
                        <td className="text-right">
                          <div className="inline-flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEdit(course)}
                              className="btn btn--quiet min-h-[30px] px-2 text-xs"
                              title="Edit mata kuliah"
                            >
                              <Edit2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDelete(course)}
                              className="btn btn--quiet min-h-[30px] px-2 text-xs text-error"
                              title="Hapus mata kuliah"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {isModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[var(--z-modal)] bg-board/40 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="stock w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-rule pb-3">
              <h2 className="text-lg font-semibold text-ink">
                {editing ? 'Edit Mata Kuliah' : 'Tambah Mata Kuliah'}
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="btn btn--quiet min-h-[30px] px-2 text-xs"
              >
                Tutup
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1">
                <label htmlFor="course-code" className="block text-sm font-medium text-ink">
                  Kode mata kuliah
                </label>
                <input
                  id="course-code"
                  type="text"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="Contoh: IF-201"
                  className="input-field font-mono"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="course-name" className="block text-sm font-medium text-ink">
                  Nama mata kuliah
                </label>
                <input
                  id="course-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Algoritma dan Struktur Data"
                  className="input-field"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="course-lecturer" className="block text-sm font-medium text-ink">
                  Dosen pengampu
                </label>
                <select
                  id="course-lecturer"
                  value={lecturerId}
                  onChange={(e) => setLecturerId(e.target.value)}
                  className="input-field cursor-pointer"
                >
                  <option value="">Pilih dosen pengampu</option>
                  {lecturers.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.full_name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="course-class" className="block text-sm font-medium text-ink">
                    Kelas
                  </label>
                  <input
                    id="course-class"
                    type="text"
                    required
                    value={className}
                    onChange={(e) => setClassName(e.target.value)}
                    placeholder="01TPLP001"
                    className="input-field"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="course-semester" className="block text-sm font-medium text-ink">
                    Semester
                  </label>
                  <input
                    id="course-semester"
                    type="number"
                    min={1}
                    max={14}
                    required
                    value={semester}
                    onChange={(e) => setSemester(Number(e.target.value))}
                    className="input-field font-mono"
                  />
                </div>
              </div>

              {errorMsg && (
                <div role="alert" className="p-3 rounded-input border border-error bg-paper text-xs text-error">
                  {errorMsg}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-rule">
                <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn--quiet">
                  Batal
                </button>
                <button type="submit" disabled={isBusy} className="btn btn--ink">
                  {isBusy ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
