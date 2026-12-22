import { AfterViewInit, ChangeDetectorRef, Component, ChangeDetectionStrategy, ElementRef, EventEmitter, HostListener, Input, OnInit, Output, ViewChild, inject } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Observable, finalize } from 'rxjs';
import { RestService } from '../services/rest.service';
import { ErrorService } from '../services/error.service';
import { ProfileService } from '../services/profile.service';

import * as Models from '../models';

@Component({
  selector: 'app-dialog-create-profile',
  imports: [NgTemplateOutlet, FormsModule],
  templateUrl: './dialog-create-profile.component.html',
  styleUrl: './dialog-create-profile.component.scss',
  changeDetection: ChangeDetectionStrategy.Eager
})
export class DialogCreateProfileComponent implements OnInit, AfterViewInit {
  @Input() isEdit: boolean = false;
  @Input() currentProfileId: number | null = null;

  @Output() closeDialog = new EventEmitter<void>();

  profile: Models.Profile = new Models.Profile('', 0);
  profileImages: string[] = Models.ProfileImages;

  /** New profiles start with any picture, so only a name is missing. */
  selectedImageIndex: number = Math.floor(Math.random() * Models.ProfileImages.length);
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
    return this.profile.name.trim().length > 2;
  }

  /** Picture shown in the preview. */
  get picture(): string {
    return Models.profileImage(this.selectedImageIndex);
  }

  ngOnInit(): void {
    const existing = this.profileService.profilesSubject.value.find(({ id }) => id === this.currentProfileId);
    if (this.isEdit && existing) this.edit(existing);
  }

  /** Fills the form with a copy of the profile (also if its language is not in our list). */
  private edit(profile: Models.Profile): void {
    this.profile = { ...profile };
    this.savedName = profile.name;
    this.selectedImageIndex = profile.avatar_id;
    if (!this.languages.some(({ code }) => code === profile.language)) {
      this.languages.push({ code: profile.language, label: profile.language });
    }
  }

  /** Focuses the name (not on touch screens, where the keyboard would cover the dialog). */
  ngAfterViewInit(): void {
    if (window.matchMedia('(hover: hover)').matches) this.nameInput?.nativeElement.focus();
  }

  selectImage(index: number) {
    this.selectedImageIndex = index;
  }

  /** Saves profile (create or update). */
  createOrEdit() {
    if (!this.valid || this.loading) return;
    const payload = { name: this.profile.name.trim(), avatar_id: this.selectedImageIndex, language: this.profile.language };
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
