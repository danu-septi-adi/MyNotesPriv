import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Keyboard,
  Platform,
  Dimensions,
} from 'react-native';
import { useEffect, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useColors } from '../hooks/useColors';
import { BorderRadius } from '../constants/theme';

interface Props {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export default function ModalForm({ visible, title, onClose, children, footer }: Props) {
  const { colors } = useColors();
  const insets = useSafeAreaInsets();
  const c = colors;

  const [kbHeight, setKbHeight] = useState(0);
  const [containerHeight, setContainerHeight] = useState(0);
  const [baseHeight, setBaseHeight] = useState(Dimensions.get('window').height);

  useEffect(() => {
    if (!visible) {
      setKbHeight(0);
      return;
    }

    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, e => {
      setKbHeight(e.endCoordinates?.height || 0);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKbHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [visible]);

  const handleClose = () => {
    Keyboard.dismiss();
    setKbHeight(0);
    onClose();
  };

  // Deteksi apakah OS (Android adjustResize) sudah mengecilkan container Modal saat keyboard muncul.
  // Jika container sudah menyusut mendekati (baseHeight - kbHeight), jangan dorong lagi agar tidak double-lift!
  const effectiveBase = baseHeight || Dimensions.get('window').height;
  const effectiveContainer = containerHeight || effectiveBase;
  const alreadyResizedByOS =
    Platform.OS === 'android' &&
    kbHeight > 0 &&
    containerHeight > 0 &&
    effectiveBase - containerHeight >= kbHeight * 0.5;

  const keyboardOffset = kbHeight > 0 && !alreadyResizedByOS ? kbHeight : 0;
  const availableHeight = effectiveContainer - keyboardOffset;
  const maxSheetHeight = Math.max(availableHeight - Math.max(insets.top, 24) - 12, 260);
  const sheetBottomPad = kbHeight > 0 ? 12 : Math.max(insets.bottom, 16);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <View
        style={{
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.52)',
          justifyContent: 'flex-end',
        }}
        onLayout={e => {
          const h = e.nativeEvent.layout.height;
          setContainerHeight(h);
          if (kbHeight === 0 && h > 0) {
            setBaseHeight(prev => Math.max(prev, h));
          }
        }}
      >
        <TouchableOpacity
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
          activeOpacity={1}
          onPress={handleClose}
        />

        <View
          style={{
            backgroundColor: c.surface,
            borderTopLeftRadius: BorderRadius.xl + 4,
            borderTopRightRadius: BorderRadius.xl + 4,
            borderTopWidth: 1,
            borderColor: c.surfaceBorder,
            marginBottom: keyboardOffset,
            maxHeight: maxSheetHeight,
            paddingBottom: sheetBottomPad,
            overflow: 'hidden',
          }}
        >
          {/* Handle */}
          <View style={{ alignItems: 'center', paddingTop: 10, paddingBottom: 4 }}>
            <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: c.gray300 }} />
          </View>

          {/* Header */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingHorizontal: 18,
              paddingBottom: 10,
              borderBottomWidth: 1,
              borderBottomColor: c.surfaceBorder,
            }}
          >
            <Text style={{ flex: 1, fontSize: 17, fontWeight: '800', color: c.text }}>{title}</Text>
            <TouchableOpacity onPress={handleClose} style={{ padding: 4 }}>
              <MaterialCommunityIcons name="close" size={22} color={c.textMuted} />
            </TouchableOpacity>
          </View>

          {/* Scrollable Form Content */}
          <ScrollView
            style={{ flexShrink: 1 }}
            contentContainerStyle={{ paddingTop: 12, paddingBottom: 12 }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            bounces={false}
          >
            {children}
          </ScrollView>

          {/* Anchored Footer right above keyboard */}
          {footer && (
            <View
              style={{
                paddingHorizontal: 16,
                paddingTop: 10,
                borderTopWidth: 1,
                borderTopColor: c.surfaceBorder,
                backgroundColor: c.surface,
              }}
            >
              {footer}
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}
