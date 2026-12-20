import { AfterViewInit, ChangeDetectorRef, Component, ChangeDetectionStrategy, ElementRef, EventEmitter, HostListener, Input, OnInit, Output, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Observable, finalize } from 'rxjs';
import { RestService } from '../services/rest.service';
import { ErrorService } from '../services/error.service';
import { ProfileService } from '../services/profile.service';

import * as Models from '../models';

@Component({
  selector: 'app-dialog-create-profile',
  imports: [CommonModule, FormsModule],
  templateUrl: './dialog-create-profile.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './dialog-create-profile.component.scss'
})
export class DialogCreateProfileComponent implements OnInit, AfterViewInit {
  @Input() isEdit: boolean = false;
  @Input() currentProfileId: number | null = null;

  @Output() closeDialog = new EventEmitter<void>();

  profile: Models.Profile = new Models.Profile('', 0);
  profileImages: string[] = Models.ProfileImages;

  selectedImage: string | null = null;
  selectedImageIndex: number | null = null;
  languages = [...Models.ProfileLanguages];

  loading: boolean = false;
  /** Asking whether the profile should really be deleted. */
  confirmDelete: boolean = false;
  /** Name as stored (the input may have been changed). */
  savedName: string = '';

  @ViewChild('nameInput') nameInput?: ElementRef<HTMLInputElement>;

  private readonly cdr = inject(ChangeDetectorRef);
  private readonly rest = inject(RestService);
  private readonly error = inject(ErrorService);
  private readonly profileService = inject(ProfileService);

  get valid(): boolean {
    return this.selectedImage !== null && this.profile.name.trim().length > 2;
  }

  /** Loads profile when editing. */
  ngOnInit(): void {
    if (!this.isEdit || !this.currentProfileId) return;

    this.rest.getProfile(this.currentProfileId).subscribe({
      next: (profile) => this.edit(profile),
      error: (err) => this.error.handleError(err)
    });
  }

  /** Fills the form with an existing profile (also if its language is not in our list). */
  private edit(profile: Models.Profile): void {
    this.profile = profile;
    this.savedName = profile.name;
    if (!this.languages.some(({ code }) => code === profile.language)) {
      this.languages.push({ code: profile.language, label: profile.language });
    }
    this.selectImage(profile.avatar_id);
    this.cdr.detectChanges();
  }

  /** Focuses the name (not on touch screens, where the keyboard would cover the dialog). */
  ngAfterViewInit(): void {
    if (window.matchMedia('(hover: hover)').matches) this.nameInput?.nativeElement.focus();
  }

  /** Selects avatar, or deselects if already selected. */
  selectImage(index: number) {
    if (index === this.selectedImageIndex) {
      this.selectedImage = null;
      this.selectedImageIndex = null;
    } else {
      this.selectedImage = this.profileImages[index];
      this.selectedImageIndex = index;
    }
  }

  /** Saves profile (create or update). */
  createOrEdit() {
    if (!this.valid || this.loading) return;
    const payload = { name: this.profile.name.trim(), avatar_id: this.selectedImageIndex ?? 0, language: this.profile.language };
    this.run(this.isEdit ? this.rest.updateProfile(this.profile.id!, payload) : this.rest.addProfile(payload));
  }

  /** Asks before deleting. */
  askDelete() {
    this.confirmDelete = true;
  }

  /** Back to the form. */
  cancelDelete() {
    this.confirmDelete = false;
  }

  /** Deletes profile. */
  delete() {
    const id = this.profile.id!;
    this.run(this.rest.deleteProfile(id), () => this.profileService.onProfileDeleted(id));
  }

  /** Escape: back to the form or close. */
  @HostListener('document:keydown.escape')
  onEscape() {
    if (this.loading) return;
    if (this.confirmDelete) this.cancelDelete();
    else this.close();
  }

  /** Closes dialog without saving. */
  close() {
    this.closeDialog.emit();
  }

  /** Runs request with loading state, closes dialog on success. */
  private run(request: Observable<unknown>, onSuccess?: () => void): void {
    this.loading = true;
    this.cdr.detectChanges();

    request
      .pipe(finalize(() => {
        this.loading = false;
        this.cdr.detectChanges();
      }))
      .subscribe({
        next: () => {
          onSuccess?.();
          this.closeDialog.emit();
        },
        error: (err) => this.error.handleError(err)
      });
  }
}
