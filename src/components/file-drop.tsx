"use client";

import "filepond/dist/filepond.min.css";
import "filepond-plugin-image-preview/dist/filepond-plugin-image-preview.min.css";
import FilePondPluginFileValidateSize from "filepond-plugin-file-validate-size";
import FilePondPluginFileValidateType from "filepond-plugin-file-validate-type";
import FilePondPluginImagePreview from "filepond-plugin-image-preview";
import FilePondPluginImageResize from "filepond-plugin-image-resize";
import FilePondPluginImageTransform from "filepond-plugin-image-transform";
import { useRef } from "react";
import { FilePond, registerPlugin } from "react-filepond";
import { FileStatus } from "filepond";
import { createClient, MAX_MB, uploadFile } from "@/lib/supabase/client";

registerPlugin(
  FilePondPluginFileValidateType,
  FilePondPluginFileValidateSize,
  FilePondPluginImagePreview,
  FilePondPluginImageResize,
  FilePondPluginImageTransform,
);

const busyStatuses = [FileStatus.INIT, FileStatus.LOADING, FileStatus.PROCESSING_QUEUED, FileStatus.PROCESSING];
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
/** Longest side of a product photo after shrinking: sharp on any screen, a few hundred KB. */
const MAX_PHOTO_SIDE = 1600;

/**
 * FilePond upload box. Each file goes straight from the browser to the user's storage folder;
 * `onChange` gets the storage paths of the finished uploads.
 * Product photos are shrunk and saved as JPEG first; pattern files stay as they are, so small stitches remain readable.
 */
export function FileDrop({
  userId,
  photo,
  label,
  onChange,
  onBusyChange,
}: {
  userId: string;
  /** One product photo (shrunk), or else several pattern files (photos or PDF, unchanged). */
  photo: boolean;
  label: string;
  onChange: (files: { path: string; name: string }[]) => void;
  onBusyChange: (busy: boolean) => void;
}) {
  const pond = useRef<FilePond>(null);
  // Checked after every file event, so a failed or removed upload never leaves the form stuck on "busy".
  const refresh = () => {
    const items = pond.current?.getFiles() ?? [];
    onBusyChange(items.some((item) => busyStatuses.includes(item.status)));
    onChange(
      items.flatMap((item) =>
        item.serverId && item.status === FileStatus.PROCESSING_COMPLETE ? [{ path: item.serverId, name: item.filename }] : [],
      ),
    );
  };
  return (
    // The photo box is one form column wide on desktop (the form grid has a 1.25rem gap); pattern files use the full width like the pattern texts.
    <div className={photo ? "max-w-sm" : undefined}>
      <FilePond
        ref={pond}
        name="upload"
        credits={false}
        allowMultiple={!photo}
        maxFiles={photo ? 1 : null}
        acceptedFileTypes={photo ? PHOTO_TYPES : [...PHOTO_TYPES, "application/pdf"]}
        maxFileSize={`${photo ? MAX_MB.photo : MAX_MB.pattern}MB`}
        allowImageResize={photo}
        allowImageTransform={photo}
        imageResizeTargetWidth={MAX_PHOTO_SIDE}
        imageResizeTargetHeight={MAX_PHOTO_SIDE}
        imageResizeMode="contain"
        imageResizeUpscale={false}
        imageTransformOutputMimeType="image/jpeg"
        imageTransformOutputQuality={85}
        imageTransformCanvasBackgroundColor="#ffffff"
        imagePreviewMaxHeight={160}
        server={{
          process: (_field, file, _metadata, load, error) => {
            uploadFile(file as File, userId, photo).then((result) => (result.path ? load(result.path) : error(result.error ?? "Upload gagal")));
            return { abort: () => {} };
          },
          // Removing a finished upload also deletes it from storage.
          revert: (path, load) => {
            createClient()
              .storage.from("files")
              .remove([path])
              .finally(() => load());
          },
        }}
        onaddfilestart={() => onBusyChange(true)}
        onaddfile={refresh}
        onprocessfilestart={refresh}
        onprocessfile={refresh}
        onprocessfilerevert={refresh}
        onremovefile={refresh}
        labelIdle={`${label}: tarik ke sini atau <span class="filepond--label-action">pilih</span>`}
        labelInvalidField="Ada file yang tidak valid"
        labelFileWaitingForSize="Menunggu ukuran"
        labelFileSizeNotAvailable="Ukuran tidak diketahui"
        labelFileLoading="Memuat"
        labelFileLoadError="Gagal memuat"
        labelFileProcessing="Mengunggah"
        labelFileProcessingComplete="Terunggah"
        labelFileProcessingAborted="Dibatalkan"
        labelFileProcessingError="Upload gagal"
        labelFileProcessingRevertError="Gagal menghapus"
        labelFileRemoveError="Gagal menghapus"
        labelTapToCancel="ketuk untuk batal"
        labelTapToRetry="ketuk untuk coba lagi"
        labelTapToUndo="ketuk untuk hapus"
        labelButtonRemoveItem="Hapus"
        labelButtonAbortItemLoad="Batal"
        labelButtonRetryItemLoad="Coba lagi"
        labelButtonAbortItemProcessing="Batal"
        labelButtonUndoItemProcessing="Hapus"
        labelButtonRetryItemProcessing="Coba lagi"
        labelButtonProcessItem="Unggah"
        labelFileTypeNotAllowed={photo ? "Harus JPEG, PNG atau WebP" : "Harus JPEG, PNG, WebP atau PDF"}
        fileValidateTypeLabelExpectedTypes=""
        labelMaxFileSizeExceeded="File terlalu besar"
        labelMaxFileSize="Maksimal {filesize}"
      />
    </div>
  );
}
