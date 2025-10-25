import React, { useState, useRef, useEffect } from 'react';
import { StyleSheet, Text, View, Image, Button, TouchableOpacity } from 'react-native';
import * as ExpoCamera from 'expo-camera';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Resolver posibles formas de exportación de expo-camera
const Camera = ExpoCamera.Camera || ExpoCamera.default || null;
const CameraConstants = ExpoCamera.Constants || (ExpoCamera.default && ExpoCamera.default.Constants) || null;

export default function App() {
  const [hasPermission, setHasPermission] = useState(null);
  const [photo, setPhoto] = useState(null);
  const [photoDatetime, setPhotoDatetime] = useState(null);
  const cameraRef = useRef(null);

  // Fallbacks defensivos para constantes
  const CAMERA_TYPES = CameraConstants && CameraConstants.Type
    ? CameraConstants.Type
    : { back: 'back', front: 'front' };
  const FLASH_MODES = CameraConstants && CameraConstants.FlashMode
    ? CameraConstants.FlashMode
    : { off: 'off', on: 'on' };

  const [type, setType] = useState(CAMERA_TYPES.back);
  const [flash, setFlash] = useState(FLASH_MODES.off);

  useEffect(() => {
    (async () => {
      try {
        // Pedir permisos solo si el módulo existe
        if (ExpoCamera && typeof ExpoCamera.requestCameraPermissionsAsync === 'function') {
          const { status } = await ExpoCamera.requestCameraPermissionsAsync();
          setHasPermission(status === 'granted');
        } else {
          // Si no hay soporte, marcar como denegado para mostrar mensaje
          setHasPermission(false);
        }

        const savedPhoto = await AsyncStorage.getItem('ultimaFoto');
        const savedDatetime = await AsyncStorage.getItem('ultimaFotoDatetime');
        if (savedPhoto) setPhoto(savedPhoto);
        if (savedDatetime) setPhotoDatetime(savedDatetime);
      } catch (e) {
        console.warn('Error inicializando cámara o AsyncStorage', e);
        setHasPermission(false);
      }
    })();
  }, []);

  const takePicture = async () => {
    if (!Camera) {
      console.warn('Componente Camera no disponible');
      return;
    }
    if (cameraRef.current) {
      try {
        const options = { quality: 0.8, skipProcessing: true };
        const data = await cameraRef.current.takePictureAsync(options);
        const uri = data.uri;
        const now = new Date();
        const formatted = now.toLocaleString();
        setPhoto(uri);
        setPhotoDatetime(formatted);
        await AsyncStorage.setItem('ultimaFoto', uri);
        await AsyncStorage.setItem('ultimaFotoDatetime', formatted);
      } catch (e) {
        console.warn('Error al tomar la foto', e);
      }
    }
  };

  const toggleCameraType = () => {
    setType((current) =>
      current === CAMERA_TYPES.back ? CAMERA_TYPES.front : CAMERA_TYPES.back
    );
  };

  const toggleFlash = () => {
    setFlash((current) =>
      current === FLASH_MODES.off ? FLASH_MODES.on : FLASH_MODES.off
    );
  };

  if (hasPermission === null) return <Text style={styles.centerText}>Solicitando permiso...</Text>;
  if (hasPermission === false) return <Text style={styles.centerText}>Permiso denegado o cámara no disponible</Text>;

  return (
    <View style={{ flex: 1 }}>
      {!photo ? (
        Camera ? (
          <Camera
            style={{ flex: 1 }}
            ref={cameraRef}
            type={type}
            flashMode={flash}
          >
            <View style={styles.controlsContainer}>
              <TouchableOpacity style={styles.controlButton} onPress={toggleCameraType}>
                <Text style={styles.controlText}>Cambiar cámara</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.controlButton} onPress={toggleFlash}>
                <Text style={styles.controlText}>
                  {flash === FLASH_MODES.off ? 'Flash: OFF' : 'Flash: ON'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.captureButton} onPress={takePicture}>
                <Text style={styles.captureText}>Tomar foto</Text>
              </TouchableOpacity>
            </View>
          </Camera>
        ) : (
          <View style={styles.noCameraContainer}>
            <Text style={styles.centerText}>Módulo de cámara no disponible en este entorno</Text>
          </View>
        )
      ) : (
        <View style={{ flex: 1 }}>
          <Image source={{ uri: photo }} style={{ flex: 1 }} resizeMode="cover" />
          <View style={styles.photoInfo}>
            <Text style={styles.photoInfoText}>Fecha y hora: <Text style={{ fontWeight: 'bold' }}>{photoDatetime}</Text></Text>
          </View>
          <View style={styles.bottomButtons}>
            <Button title="Volver a cámara" onPress={() => setPhoto(null)} />
            <Button title="Eliminar foto" onPress={async () => {
              setPhoto(null);
              setPhotoDatetime(null);
              await AsyncStorage.removeItem('ultimaFoto');
              await AsyncStorage.removeItem('ultimaFotoDatetime');
            }} />
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  controlsContainer: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  controlButton: {
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  controlText: {
    color: 'white',
    fontSize: 14,
  },
  captureButton: {
    backgroundColor: '#fff',
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 40,
    alignSelf: 'center',
  },
  captureText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '600',
  },
  photoInfo: {
    position: 'absolute',
    top: 40,
    left: 16,
    backgroundColor: 'rgba(0,0,0,0.45)',
    padding: 8,
    borderRadius: 6,
  },
  photoInfoText: {
    color: 'white',
    fontSize: 14,
  },
  bottomButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 12,
    backgroundColor: 'white',
  },
  centerText: {
    flex: 1,
    textAlign: 'center',
    marginTop: 40,
    fontSize: 16,
  },
  noCameraContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
});
