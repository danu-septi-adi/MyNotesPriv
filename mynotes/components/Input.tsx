import { useState } from 'react';
import { View, Text, TextInput, TextInputProps, ViewStyle } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useColors } from '../hooks/useColors';
import { BorderRadius, Spacing } from '../constants/theme';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  icon?: string;
  containerStyle?: ViewStyle;
}

export default function Input({ label, error, icon, containerStyle, style, onFocus, onBlur, ...props }: InputProps) {
  const { colors } = useColors();
  const c = colors;
  const [focused, setFocused] = useState(false);

  return (
    <View style={[{ marginBottom: Spacing.md, paddingHorizontal: Spacing.lg }, containerStyle]}>
      {label && <Text style={{ fontSize: 13, fontWeight: '600', color: c.textSecondary, marginBottom: 6 }}>{label}</Text>}
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1.5,
        borderColor: error ? c.error : focused ? c.primary : c.surfaceBorder,
        borderRadius: BorderRadius.md,
        backgroundColor: c.gray50,
        minHeight: 48,
      }}>
        {icon && <MaterialCommunityIcons name={icon as any} size={18} color={focused ? c.primary : c.textMuted} style={{ marginLeft: 12 }} />}
        <TextInput
          style={[{ flex: 1, fontSize: 15, color: c.text, paddingHorizontal: 14, paddingVertical: 11 }, icon && { paddingLeft: 8 }, style]}
          placeholderTextColor={c.textMuted}
          onFocus={(e) => { setFocused(true); onFocus?.(e); }}
          onBlur={(e) => { setFocused(false); onBlur?.(e); }}
          {...props}
        />
      </View>
      {error && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 }}>
          <MaterialCommunityIcons name="alert-circle" size={13} color={c.error} />
          <Text style={{ fontSize: 12, color: c.error, fontWeight: '500' }}>{error}</Text>
        </View>
      )}
    </View>
  );
}
