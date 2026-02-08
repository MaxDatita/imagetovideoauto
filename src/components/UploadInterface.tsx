import React, { useState, useRef, useCallback } from 'react';
import { Player } from '@remotion/player';
import { VideoSequence } from './VideoComposition';
import { generateAnimationSequence } from '../lib/animations';
import { ImageConfig, AnimationConfig } from '../lib/types';
import { detectFaceInImageElement, adjustAnimationForFace, FacePosition } from '../lib/faceDetection';
import { generateUltraSafeSequence } from '../lib/ultraSafeAnimations';

interface UploadedImage {
  file: File;
  preview: string;
  uploaded: boolean;
  serverPath?: string;
  facePosition?: FacePosition;
  id: string; // Unique ID for drag-and-drop
  smartFramingEnabled: boolean; // Toggle for face detection per image
}

export const UploadInterface: React.FC = () => {
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [duration, setDuration] = useState(4);
  const [videoConfig, setVideoConfig] = useState<ImageConfig[] | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isRendering, setIsRendering] = useState(false);
  const [renderProgress, setRenderProgress] = useState(0);
  const [dragActive, setDragActive] = useState(false);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const detectFaceInFile = async (file: File): Promise<FacePosition> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = async () => {
        const facePos = await detectFaceInImageElement(img);
        URL.revokeObjectURL(img.src);
        resolve(facePos);
      };
      img.onerror = () => {
        URL.revokeObjectURL(img.src);
        resolve({
          x: 0.5,
          y: 0.35,
          width: 0.4,
          height: 0.3,
          detected: false,
        });
      };
      img.src = URL.createObjectURL(file);
    });
  };

  const processFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const imageFiles = Array.from(files).filter(file => file.type.startsWith('image/'));

    const newImages: UploadedImage[] = await Promise.all(
      imageFiles.map(async (file) => {
        const facePosition = await detectFaceInFile(file);
        console.log('Face detection result for', file.name, ':', facePosition);
        return {
          file,
          preview: URL.createObjectURL(file),
          uploaded: false,
          facePosition,
          id: `${Date.now()}-${Math.random().toString(36).substring(7)}`,
          smartFramingEnabled: facePosition.detected, // Auto-enable if face detected
        };
      })
    );

    console.log('Processed', newImages.length, 'images');
    setImages(prev => [...prev, ...newImages]);
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    processFiles(e.dataTransfer.files);
  }, []);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    console.log('File input changed, files:', event.target.files?.length);
    processFiles(event.target.files);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const toggleSmartFraming = (index: number) => {
    setImages(prev => {
      const newImages = [...prev];
      newImages[index] = {
        ...newImages[index],
        smartFramingEnabled: !newImages[index].smartFramingEnabled,
      };
      return newImages;
    });
  };

  const removeImage = (index: number) => {
    setImages(prev => {
      const newImages = [...prev];
      URL.revokeObjectURL(newImages[index].preview);
      newImages.splice(index, 1);
      return newImages;
    });
  };

  // Drag and drop reordering handlers
  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
    // Add a semi-transparent clone effect
    if (e.currentTarget instanceof HTMLElement) {
      e.currentTarget.style.opacity = '0.5';
    }
  };

  const handleDragEnd = (e: React.DragEvent) => {
    if (e.currentTarget instanceof HTMLElement) {
      e.currentTarget.style.opacity = '1';
    }
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    e.stopPropagation();

    if (draggedIndex === null || draggedIndex === index) return;

    setDragOverIndex(index);
  };

  const handleDropImage = (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    e.stopPropagation();

    if (draggedIndex === null || draggedIndex === dropIndex) {
      setDragOverIndex(null);
      return;
    }

    const newImages = [...images];
    const draggedImage = newImages[draggedIndex];

    // Remove from old position
    newImages.splice(draggedIndex, 1);

    // Insert at new position
    newImages.splice(dropIndex, 0, draggedImage);

    setImages(newImages);
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  const handleGenerateVideo = async () => {
    if (images.length === 0) {
      alert('Por favor selecciona al menos una imagen');
      return;
    }

    setIsUploading(true);

    try {
      // Upload all images to server
      const uploadedImages: UploadedImage[] = [];

      for (const image of images) {
        const formData = new FormData();
        formData.append('file', image.file);

        const response = await fetch('http://localhost:3001/api/upload', {
          method: 'POST',
          body: formData,
        });

        if (!response.ok) {
          throw new Error('Error al subir imagen');
        }

        const data = await response.json();
        uploadedImages.push({
          ...image,
          uploaded: true,
          serverPath: data.path,
        });
      }

      setImages(uploadedImages);
      setIsUploading(false);
      setIsGenerating(true);

      // NEW ARCHITECTURE: Generate animations based on smart framing setting
      console.log('🎬 Generating animations with smart-framing + ultra-safe architecture...');

      const ultraSafeIndices: number[] = [];
      const smartFramingIndices: number[] = [];

      uploadedImages.forEach((img, index) => {
        if (img.smartFramingEnabled) {
          smartFramingIndices.push(index);
        } else {
          ultraSafeIndices.push(index);
        }
      });

      console.log(`📊 Animation strategy: ${smartFramingIndices.length} with smart framing, ${ultraSafeIndices.length} ultra-safe`);

      // Smart framing OFF: use deterministic ultra-safe animations without face-aware offsets.
      const ultraSafeAnimations = generateUltraSafeSequence(ultraSafeIndices.length);

      // Generate standard animations for images WITH smart framing
      const hasSmartFraming = uploadedImages.map(img => img.smartFramingEnabled);
      const standardAnimations = generateAnimationSequence(uploadedImages.length, hasSmartFraming);

      // Combine animations in correct order
      const animations: AnimationConfig[] = new Array(uploadedImages.length);
      let ultraSafeCounter = 0;

      uploadedImages.forEach((img, index) => {
        if (img.smartFramingEnabled) {
          // Use standard animation (will be adjusted by face detection)
          animations[index] = standardAnimations[index];
        } else {
          // Use ultra-safe animation (stable framing)
          animations[index] = ultraSafeAnimations[ultraSafeCounter];
          ultraSafeCounter++;
        }
      });

      // Apply face detection adjustments ONLY for smart framing enabled images
      const adjustedAnimations = animations.map((animation, index) => {
        const img = uploadedImages[index];
        const facePos = img.facePosition;

        // Smart framing ON: apply face detection if face found
        if (img.smartFramingEnabled && facePos && facePos.detected) {
          console.log(`✅ Image ${index + 1}: Smart framing ON - applying face-centered animation`);
          const adjusted = adjustAnimationForFace(animation, facePos);
          return {
            ...animation,
            ...adjusted,
          };
        }

        // Smart framing OFF: already using ultra-safe animation, no adjustment needed
        if (!img.smartFramingEnabled) {
          console.log(`🔒 Image ${index + 1}: Using ultra-safe animation - ${animation.type}`);
        }

        return animation;
      });

      const videoImages: ImageConfig[] = uploadedImages.map((img, index) => ({
        path: img.serverPath!,
        animation: adjustedAnimations[index],
        durationInSeconds: duration,
      }));

      setVideoConfig(videoImages);
    } catch (error) {
      console.error('Error:', error);
      alert('Error al generar el video. Asegúrate de que el servidor esté corriendo (npm run dev)');
    } finally {
      setIsGenerating(false);
      setIsUploading(false);
    }
  };

  const handleRenderVideo = async () => {
    if (!videoConfig) return;

    setIsRendering(true);
    setRenderProgress(0);

    try {
      const response = await fetch('http://localhost:3001/api/render', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ images: videoConfig }),
      });

      if (!response.ok) {
        throw new Error('Error al renderizar el video');
      }

      const data = await response.json();
      setRenderProgress(100);

      // Auto-download
      const downloadUrl = `http://localhost:3001/api/download/${data.filename}`;
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = data.filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      alert('¡Video renderizado y descargado exitosamente!');
    } catch (error) {
      console.error('Error al renderizar:', error);
      alert('Error al renderizar el video. Revisa la consola para más detalles.');
    } finally {
      setIsRendering(false);
    }
  };

  const handleReset = () => {
    images.forEach(img => URL.revokeObjectURL(img.preview));
    setImages([]);
    setVideoConfig(null);
    setRenderProgress(0);
  };

  const totalDuration = images.length * duration;
  const totalFrames = totalDuration * 30;

  // Count faces that are detected AND have smart framing enabled
  const facesDetected = images.filter(img => img.facePosition?.detected).length;
  const smartFramingActive = images.filter(img => img.smartFramingEnabled && img.facePosition?.detected).length;

  return (
    <div style={styles.container}>
      {/* Animated Background */}
      <div style={styles.backgroundGradient} />
      <div style={styles.grain} />

      <header style={styles.header}>
        <div style={styles.titleWrapper}>
          <h1 style={styles.title}>CINEMATIC EDITOR</h1>
          <div style={styles.titleAccent} />
        </div>
        <p style={styles.subtitle}>Transforma imágenes en videos increíbles</p>
        {facesDetected > 0 && images.length > 0 && (
          <div style={styles.faceDetectionBadge}>
            <span style={styles.badgeIcon}>✨</span>
            <span>
              {facesDetected} face{facesDetected > 1 ? 's' : ''} detected
              {smartFramingActive > 0 && ` — ${smartFramingActive} with smart framing`}
            </span>
          </div>
        )}
      </header>

      {!videoConfig ? (
        <div style={styles.uploadSection}>
          {/* Drag and Drop Area */}
          <div
            style={{
              ...styles.dropZone,
              ...(dragActive ? styles.dropZoneActive : {}),
            }}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleFileSelect}
              style={styles.fileInput}
            />
            <div style={styles.dropZoneContent}>
              <div style={styles.uploadIconWrapper}>
                <svg width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="17 8 12 3 7 8" />
                  <line x1="12" y1="3" x2="12" y2="15" />
                </svg>
              </div>
              <h3 style={styles.dropZoneTitle}>
                Arrastra tus imágenes aquí
              </h3>
              <p style={styles.dropZoneSubtitle}>
                o haz clic para buscar
              </p>
              <button
                onClick={(e) => {
                  console.log('🔵 Select Files button clicked!');
                  e.stopPropagation();
                  // REMOVED e.preventDefault() - This was blocking the file picker!
                  console.log('🔵 fileInputRef.current:', fileInputRef.current);
                  if (fileInputRef.current) {
                    console.log('🔵 Triggering file input click...');
                    fileInputRef.current.click();
                  } else {
                    console.error('🔴 fileInputRef.current is null!');
                  }
                }}
                style={styles.selectButton}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0 12px 40px rgba(255, 107, 107, 0.4)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 6px 24px rgba(255, 107, 107, 0.3)';
                }}
              >
                Seleccionar Archivos
              </button>
              <p style={styles.dropZoneHint}>
                JPG, PNG, WEBP • Máximo 50MB por imagen
              </p>
            </div>
          </div>

          {/* Image Timeline */}
          {images.length > 0 && (
            <div style={styles.timelineCard}>
              <div style={styles.timelineHeader}>
                <div>
                  <h2 style={styles.timelineTitle}>LÍNEA DE TIEMPO</h2>
                  <p style={styles.timelineSubtitle}>
                    {images.length} {images.length === 1 ? 'frame' : 'frames'} • Arrastra para reordenar
                    {facesDetected > 0 && ' • Haz clic en el icono de rostro para alternar el framing inteligente'}
                  </p>
                </div>
                <button
                  onClick={handleReset}
                  style={styles.clearButton}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.15)';
                    e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.5)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.05)';
                    e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.2)';
                  }}
                >
                  Limpiar todas
                </button>
              </div>

              <div style={styles.timelineGrid}>
                {images.map((image, index) => (
                  <div
                    key={image.id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, index)}
                    onDragEnd={handleDragEnd}
                    onDragOver={(e) => handleDragOver(e, index)}
                    onDrop={(e) => handleDropImage(e, index)}
                    style={{
                      ...styles.timelineItem,
                      ...(draggedIndex === index ? styles.timelineItemDragging : {}),
                      ...(dragOverIndex === index && draggedIndex !== index ? styles.timelineItemDragOver : {}),
                    }}
                  >
                    <div style={styles.frameNumber}>{String(index + 1).padStart(2, '0')}</div>
                    <div style={styles.imageWrapper}>
                      <img
                        src={image.preview}
                        alt={`Frame ${index + 1}`}
                        style={styles.timelineImage}
                        draggable={false}
                      />
                      <div style={styles.imageOverlay} />
                    </div>
                    <button
                      onClick={() => removeImage(index)}
                      style={styles.removeButton}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = 'rgba(255, 59, 48, 0.9)';
                        e.currentTarget.style.transform = 'scale(1.1)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = 'rgba(0, 0, 0, 0.8)';
                        e.currentTarget.style.transform = 'scale(1)';
                      }}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <line x1="18" y1="6" x2="6" y2="18" />
                        <line x1="6" y1="6" x2="18" y2="18" />
                      </svg>
                    </button>
                    <div style={styles.dragHandle}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                        <circle cx="9" cy="5" r="1.5" />
                        <circle cx="9" cy="12" r="1.5" />
                        <circle cx="9" cy="19" r="1.5" />
                        <circle cx="15" cy="5" r="1.5" />
                        <circle cx="15" cy="12" r="1.5" />
                        <circle cx="15" cy="19" r="1.5" />
                      </svg>
                    </div>
                    {image.facePosition?.detected && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleSmartFraming(index);
                        }}
                        style={{
                          ...styles.smartFramingToggle,
                          ...(image.smartFramingEnabled ? styles.smartFramingToggleActive : styles.smartFramingToggleInactive),
                        }}
                        title={image.smartFramingEnabled ? "Smart framing ON - Click to disable" : "Smart framing OFF - Click to enable"}
                        onMouseEnter={(e) => {
                          if (image.smartFramingEnabled) {
                            e.currentTarget.style.backgroundColor = 'rgba(255, 107, 107, 1)';
                          } else {
                            e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.3)';
                          }
                        }}
                        onMouseLeave={(e) => {
                          if (image.smartFramingEnabled) {
                            e.currentTarget.style.backgroundColor = 'rgba(255, 107, 107, 0.9)';
                          } else {
                            e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.2)';
                          }
                        }}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                        </svg>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Configuration Panel */}
          {images.length > 0 && (
            <div style={styles.configCard}>
              <h2 style={styles.configTitle}>SETTINGS</h2>
              <div style={styles.configGrid}>
                <div style={styles.configSection}>
                  <label style={styles.configLabel}>Duración por frame</label>
                  <div style={styles.inputGroup}>
                    <input
                      type="number"
                      min="2"
                      max="10"
                      value={duration}
                      onChange={(e) => setDuration(parseInt(e.target.value))}
                      style={styles.numberInput}
                    />
                    <span style={styles.inputUnit}>seg</span>
                  </div>
                </div>
                <div style={styles.statsBox}>
                  <div style={styles.statItem}>
                    <span style={styles.statLabel}>Total de frames</span>
                    <span style={styles.statValue}>{images.length}</span>
                  </div>
                  <div style={styles.statDivider} />
                  <div style={styles.statItem}>
                    <span style={styles.statLabel}>Duración</span>
                    <span style={styles.statValue}>{totalDuration}s</span>
                  </div>
                  <div style={styles.statDivider} />
                  <div style={styles.statItem}>
                    <span style={styles.statLabel}>Salida</span>
                    <span style={styles.statValue}>9:16</span>
                  </div>
                  {facesDetected > 0 && (
                    <>
                      <div style={styles.statDivider} />
                      <div style={styles.statItem}>
                        <span style={styles.statLabel}>Framing inteligente</span>
                        <span style={styles.statValue}>{smartFramingActive}/{facesDetected}</span>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Generate Button */}
          {images.length > 0 && (
            <button
              onClick={handleGenerateVideo}
              disabled={isGenerating || isUploading}
              style={{
                ...styles.generateButton,
                ...(isGenerating || isUploading ? styles.disabledButton : {}),
              }}
              onMouseEnter={(e) => {
                if (!isGenerating && !isUploading) {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0 20px 60px rgba(255, 107, 107, 0.5)';
                }
              }}
              onMouseLeave={(e) => {
                if (!isGenerating && !isUploading) {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 10px 40px rgba(255, 107, 107, 0.4)';
                }
              }}
            >
              {isUploading ? (
                <>
                  <div style={styles.spinner} />
                  Subiendo frames...
                </>
              ) : isGenerating ? (
                <>
                  <div style={styles.spinner} />
                  Generando...
                </>
              ) : (
                'Generar Preview'
              )}
            </button>
          )}
        </div>
      ) : (
        <div style={styles.playerSection}>
          <h2 style={styles.playerTitle}>PREVIEW</h2>
          <div style={styles.playerWrapper}>
            <div style={styles.playerContainer}>
              <Player
                component={VideoSequence}
                inputProps={{ images: videoConfig }}
                durationInFrames={totalFrames}
                compositionWidth={1080}
                compositionHeight={1920}
                fps={30}
                style={styles.player}
                controls
                loop
              />
            </div>
            <div style={styles.playerInfo}>
              <div style={styles.infoRow}>
                <span style={styles.infoLabel}>Frames</span>
                <span style={styles.infoValue}>{videoConfig.length}</span>
              </div>
              <div style={styles.infoRow}>
                <span style={styles.infoLabel}>Duración</span>
                <span style={styles.infoValue}>{totalDuration}s</span>
              </div>
              <div style={styles.infoRow}>
                <span style={styles.infoLabel}>Resolución</span>
                <span style={styles.infoValue}>1080×1920</span>
              </div>
              <div style={styles.infoRow}>
                <span style={styles.infoLabel}>Formato</span>
                <span style={styles.infoValue}>MP4 (H.264)</span>
              </div>
              {smartFramingActive > 0 && (
                <div style={styles.infoRow}>
                  <span style={styles.infoLabel}>Framing inteligente</span>
                  <span style={styles.infoValue}>{smartFramingActive} active</span>
                </div>
              )}
            </div>
          </div>

          {isRendering && (
            <div style={styles.renderProgress}>
              <div style={styles.progressLabel}>Renderizando video...</div>
              <div style={styles.progressBar}>
                <div
                  style={{
                    ...styles.progressFill,
                    width: `${renderProgress}%`,
                  }}
                />
              </div>
              <div style={styles.progressValue}>{renderProgress}%</div>
            </div>
          )}

          <div style={styles.actions}>
            <button
              onClick={handleReset}
              style={styles.secondaryButton}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.15)';
                e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.5)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'transparent';
                e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.3)';
              }}
            >
              ← Nueva secuencia
            </button>
            <button
              style={{
                ...styles.renderButton,
                ...(isRendering ? styles.disabledButton : {}),
              }}
              onClick={handleRenderVideo}
              disabled={isRendering}
              onMouseEnter={(e) => {
                if (!isRendering) {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0 20px 60px rgba(52, 211, 153, 0.5)';
                }
              }}
              onMouseLeave={(e) => {
                if (!isRendering) {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 10px 40px rgba(52, 211, 153, 0.4)';
                }
              }}
            >
              {isRendering ? (
                <>
                  <div style={styles.spinner} />
                  Renderizando...
                </>
              ) : (
                'Render & Descargar'
              )}
            </button>
          </div>
        </div>
      )}

      {/* Tips Footer */}
      <div style={styles.footer}>
        <div style={styles.tipsGrid}>
          <div style={styles.tipItem}>
            <div style={styles.tipIcon}>🎯</div>
            <div style={styles.tipText}>Detección automática de rostros y framing inteligente</div>
          </div>
          <div style={styles.tipItem}>
            <div style={styles.tipIcon}>📐</div>
            <div style={styles.tipText}>Optimizado para el formato vertical 9:16</div>
          </div>
          <div style={styles.tipItem}>
            <div style={styles.tipIcon}>✨</div>
            <div style={styles.tipText}>Selección aleatoria de animación por frame</div>
          </div>
          <div style={styles.tipItem}>
            <div style={styles.tipIcon}>🎬</div>
            <div style={styles.tipText}>Listo para exportar a redes sociales</div>
          </div>
        </div>
      </div>
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  container: {
    position: 'relative',
    minHeight: '100vh',
    padding: '60px 24px',
    fontFamily: '"SF Pro Display", -apple-system, BlinkMacSystemFont, sans-serif',
    color: '#ffffff',
    overflow: 'hidden',
  },
  backgroundGradient: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'linear-gradient(135deg, #0f0c29 0%, #302b63 50%, #24243e 100%)',
    zIndex: -2,
  },
  grain: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='0.05'/%3E%3C/svg%3E")`,
    opacity: 0.5,
    zIndex: -1,
    pointerEvents: 'none',
  },
  header: {
    textAlign: 'center',
    marginBottom: '60px',
    maxWidth: '900px',
    margin: '0 auto 60px',
  },
  titleWrapper: {
    position: 'relative',
    display: 'inline-block',
    marginBottom: '16px',
  },
  title: {
    fontSize: '72px',
    fontWeight: '900',
    margin: 0,
    letterSpacing: '-2px',
    background: 'linear-gradient(135deg, #ff6b6b 0%, #ee5a6f 50%, #c44569 100%)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    backgroundClip: 'text',
    textTransform: 'uppercase',
    lineHeight: 1,
  },
  titleAccent: {
    position: 'absolute',
    bottom: '-8px',
    left: '50%',
    transform: 'translateX(-50%)',
    width: '60%',
    height: '3px',
    background: 'linear-gradient(90deg, transparent, #ff6b6b, transparent)',
    borderRadius: '2px',
  },
  subtitle: {
    fontSize: '18px',
    color: 'rgba(255, 255, 255, 0.7)',
    fontWeight: '400',
    letterSpacing: '0.5px',
    margin: '16px 0 0 0',
  },
  faceDetectionBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    marginTop: '20px',
    padding: '10px 20px',
    backgroundColor: 'rgba(255, 107, 107, 0.15)',
    border: '1px solid rgba(255, 107, 107, 0.3)',
    borderRadius: '100px',
    fontSize: '14px',
    fontWeight: '500',
    letterSpacing: '0.3px',
  },
  badgeIcon: {
    fontSize: '16px',
  },
  uploadSection: {
    maxWidth: '1200px',
    margin: '0 auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '32px',
  },
  dropZone: {
    border: '2px dashed rgba(255, 255, 255, 0.2)',
    borderRadius: '24px',
    padding: '80px 40px',
    textAlign: 'center',
    cursor: 'pointer',
    transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    backdropFilter: 'blur(10px)',
    position: 'relative',
    overflow: 'hidden',
  },
  dropZoneActive: {
    borderColor: '#ff6b6b',
    backgroundColor: 'rgba(255, 107, 107, 0.08)',
    transform: 'scale(1.01)',
    boxShadow: '0 0 40px rgba(255, 107, 107, 0.3)',
  },
  dropZoneContent: {
    position: 'relative',
    zIndex: 1,
  },
  uploadIconWrapper: {
    display: 'inline-block',
    marginBottom: '24px',
    color: 'rgba(255, 255, 255, 0.5)',
    transition: 'all 0.3s ease',
  },
  dropZoneTitle: {
    fontSize: '28px',
    fontWeight: '700',
    margin: '0 0 8px 0',
    letterSpacing: '-0.5px',
  },
  dropZoneSubtitle: {
    fontSize: '16px',
    color: 'rgba(255, 255, 255, 0.5)',
    margin: '0 0 32px 0',
  },
  dropZoneHint: {
    fontSize: '13px',
    color: 'rgba(255, 255, 255, 0.4)',
    marginTop: '16px',
  },
  fileInput: {
    position: 'absolute',
    width: '1px',
    height: '1px',
    padding: 0,
    margin: '-1px',
    overflow: 'hidden',
    clip: 'rect(0, 0, 0, 0)',
    border: 0,
    opacity: 0,
  },
  selectButton: {
    padding: '14px 32px',
    fontSize: '15px',
    fontWeight: '600',
    borderRadius: '12px',
    border: 'none',
    cursor: 'pointer',
    background: 'linear-gradient(135deg, #ff6b6b 0%, #ee5a6f 100%)',
    color: '#fff',
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    boxShadow: '0 6px 24px rgba(255, 107, 107, 0.3)',
    letterSpacing: '0.3px',
  },
  timelineCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: '24px',
    padding: '32px',
    backdropFilter: 'blur(10px)',
    border: '1px solid rgba(255, 255, 255, 0.1)',
  },
  timelineHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '32px',
  },
  timelineTitle: {
    fontSize: '20px',
    fontWeight: '800',
    margin: '0 0 4px 0',
    letterSpacing: '1px',
    textTransform: 'uppercase',
  },
  timelineSubtitle: {
    fontSize: '14px',
    color: 'rgba(255, 255, 255, 0.5)',
    margin: 0,
  },
  clearButton: {
    padding: '10px 20px',
    fontSize: '14px',
    fontWeight: '600',
    borderRadius: '10px',
    border: '1px solid rgba(255, 255, 255, 0.2)',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    color: '#fff',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    letterSpacing: '0.3px',
  },
  timelineGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
    gap: '20px',
  },
  timelineItem: {
    position: 'relative',
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderRadius: '16px',
    overflow: 'hidden',
    cursor: 'grab',
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    border: '2px solid rgba(255, 255, 255, 0.1)',
  },
  timelineItemDragging: {
    opacity: 0.5,
    cursor: 'grabbing',
    transform: 'scale(0.95)',
  },
  timelineItemDragOver: {
    borderColor: '#ff6b6b',
    boxShadow: '0 0 20px rgba(255, 107, 107, 0.4)',
    transform: 'scale(1.02)',
  },
  frameNumber: {
    position: 'absolute',
    top: '12px',
    left: '12px',
    padding: '6px 12px',
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    borderRadius: '8px',
    fontSize: '14px',
    fontWeight: '700',
    letterSpacing: '1px',
    zIndex: 2,
    fontFamily: 'monospace',
  },
  imageWrapper: {
    position: 'relative',
    width: '100%',
    height: '280px',
  },
  timelineImage: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    display: 'block',
  },
  imageOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'linear-gradient(180deg, transparent 0%, rgba(0, 0, 0, 0.3) 100%)',
    pointerEvents: 'none',
  },
  removeButton: {
    position: 'absolute',
    top: '12px',
    right: '12px',
    width: '36px',
    height: '36px',
    borderRadius: '10px',
    border: 'none',
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    color: '#fff',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'all 0.2s ease',
    zIndex: 2,
  },
  dragHandle: {
    position: 'absolute',
    bottom: '12px',
    right: '12px',
    width: '36px',
    height: '36px',
    borderRadius: '10px',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    color: 'rgba(255, 255, 255, 0.5)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  smartFramingToggle: {
    position: 'absolute',
    bottom: '12px',
    left: '12px',
    padding: '8px',
    borderRadius: '8px',
    border: 'none',
    color: '#fff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  },
  smartFramingToggleActive: {
    backgroundColor: 'rgba(255, 107, 107, 0.9)',
  },
  smartFramingToggleInactive: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    opacity: 0.6,
  },
  configCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: '24px',
    padding: '32px',
    backdropFilter: 'blur(10px)',
    border: '1px solid rgba(255, 255, 255, 0.1)',
  },
  configTitle: {
    fontSize: '20px',
    fontWeight: '800',
    margin: '0 0 24px 0',
    letterSpacing: '1px',
    textTransform: 'uppercase',
  },
  configGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 2fr',
    gap: '32px',
    alignItems: 'center',
  },
  configSection: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  configLabel: {
    fontSize: '14px',
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.7)',
    letterSpacing: '0.5px',
    textTransform: 'uppercase',
  },
  inputGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  numberInput: {
    padding: '14px 20px',
    fontSize: '24px',
    fontWeight: '700',
    borderRadius: '12px',
    border: '2px solid rgba(255, 255, 255, 0.2)',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    color: '#fff',
    width: '100px',
    textAlign: 'center',
    fontFamily: 'monospace',
    transition: 'all 0.2s ease',
  },
  inputUnit: {
    fontSize: '16px',
    color: 'rgba(255, 255, 255, 0.5)',
    fontWeight: '600',
  },
  statsBox: {
    display: 'flex',
    gap: '24px',
    padding: '24px',
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderRadius: '16px',
    border: '1px solid rgba(255, 255, 255, 0.1)',
  },
  statItem: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  statLabel: {
    fontSize: '12px',
    color: 'rgba(255, 255, 255, 0.5)',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
  },
  statValue: {
    fontSize: '24px',
    fontWeight: '700',
    fontFamily: 'monospace',
  },
  statDivider: {
    width: '1px',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  generateButton: {
    width: '100%',
    padding: '20px',
    fontSize: '18px',
    fontWeight: '700',
    borderRadius: '16px',
    border: 'none',
    cursor: 'pointer',
    background: 'linear-gradient(135deg, #ff6b6b 0%, #ee5a6f 100%)',
    color: '#fff',
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    boxShadow: '0 10px 40px rgba(255, 107, 107, 0.4)',
    letterSpacing: '0.5px',
    textTransform: 'uppercase',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '12px',
  },
  disabledButton: {
    opacity: 0.5,
    cursor: 'not-allowed',
    transform: 'none !important',
  },
  spinner: {
    width: '20px',
    height: '20px',
    border: '3px solid rgba(255, 255, 255, 0.3)',
    borderTop: '3px solid #fff',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite',
  },
  playerSection: {
    maxWidth: '800px',
    margin: '0 auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '32px',
  },
  playerTitle: {
    fontSize: '20px',
    fontWeight: '800',
    margin: 0,
    letterSpacing: '1px',
    textTransform: 'uppercase',
    textAlign: 'center',
  },
  playerWrapper: {
    display: 'grid',
    gridTemplateColumns: 'auto 1fr',
    gap: '32px',
    alignItems: 'start',
  },
  playerContainer: {
    borderRadius: '24px',
    overflow: 'hidden',
    boxShadow: '0 20px 60px rgba(0, 0, 0, 0.5)',
    border: '2px solid rgba(255, 255, 255, 0.1)',
  },
  player: {
    width: '360px',
    height: '640px',
    display: 'block',
  },
  playerInfo: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  infoRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '16px',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: '12px',
    border: '1px solid rgba(255, 255, 255, 0.1)',
  },
  infoLabel: {
    fontSize: '13px',
    color: 'rgba(255, 255, 255, 0.6)',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
  },
  infoValue: {
    fontSize: '16px',
    fontWeight: '700',
    fontFamily: 'monospace',
  },
  renderProgress: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  progressLabel: {
    fontSize: '14px',
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'center',
    letterSpacing: '0.5px',
    textTransform: 'uppercase',
  },
  progressBar: {
    width: '100%',
    height: '8px',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: '100px',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    background: 'linear-gradient(90deg, #34d399, #10b981)',
    transition: 'width 0.3s ease',
    borderRadius: '100px',
  },
  progressValue: {
    fontSize: '12px',
    fontWeight: '700',
    fontFamily: 'monospace',
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'center',
  },
  actions: {
    display: 'flex',
    gap: '16px',
    justifyContent: 'center',
  },
  secondaryButton: {
    padding: '16px 32px',
    fontSize: '15px',
    fontWeight: '600',
    borderRadius: '12px',
    border: '2px solid rgba(255, 255, 255, 0.3)',
    backgroundColor: 'transparent',
    color: '#fff',
    cursor: 'pointer',
    transition: 'all 0.3s ease',
    letterSpacing: '0.3px',
  },
  renderButton: {
    padding: '16px 32px',
    fontSize: '15px',
    fontWeight: '700',
    borderRadius: '12px',
    border: 'none',
    cursor: 'pointer',
    background: 'linear-gradient(135deg, #34d399 0%, #10b981 100%)',
    color: '#fff',
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    boxShadow: '0 10px 40px rgba(52, 211, 153, 0.4)',
    letterSpacing: '0.5px',
    textTransform: 'uppercase',
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  footer: {
    maxWidth: '1200px',
    margin: '60px auto 0',
    padding: '32px',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: '24px',
    border: '1px solid rgba(255, 255, 255, 0.1)',
  },
  tipsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
    gap: '24px',
  },
  tipItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
  },
  tipIcon: {
    fontSize: '24px',
    flexShrink: 0,
  },
  tipText: {
    fontSize: '14px',
    color: 'rgba(255, 255, 255, 0.7)',
    lineHeight: '1.5',
  },
};

// Add keyframe animation for spinner
const styleSheet = document.createElement('style');
styleSheet.textContent = `
  @keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }
`;
document.head.appendChild(styleSheet);
