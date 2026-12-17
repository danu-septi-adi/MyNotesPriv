import { TouchableOpacity, Text, ActivityIndicator, ViewStyle, TextStyle, StyleProp } from 'react-native';
import { useColors } from '../hooks/useColors';
import { BorderRadius, Spacing } from '../constants/theme';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export default function Button({ title, onPress, variant = 'primary', size = 'md', loading, disabled, style, textStyle }: ButtonProps) {
  const { colors } = useColors();
  const c = colors;

  const btnStyle: StyleProp<ViewStyle> = [
    {
      borderRadius: BorderRadius.md + 2,
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'row',
    },
    variant === 'primary' && {
      backgroundColor: c.primary,
      elevation: 2,
      shadowColor: c.primary,
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.25,
      shadowRadius: 6,
    },
    variant === 'secondary' && { backgroundColor: c.gray100 },
    variant === 'outline' && { backgroundColor: c.surface, borderWidth: 1.5, borderColor: c.gray200 },
    variant === 'danger' && { backgroundColor: c.error, elevation: 2 },
    size === 'sm' && { paddingVertical: Spacing.sm, paddingHorizontal: Spacing.lg, minHeight: 40 },
    size === 'md' && { paddingVertical: Spacing.md, paddingHorizontal: Spacing.xl, minHeight: 48 },
    size === 'lg' && { paddingVertical: Spacing.lg, paddingHorizontal: Spacing.xxl, minHeight: 54 },
    (disabled || loading) && { opacity: 0.5 },
    style,
  ];

  const txtStyle: StyleProp<TextStyle> = [
    { fontWeight: '700' },
    variant === 'primary' && { color: '#fff' },
    variant === 'secondary' && { color: c.text },
    variant === 'outline' && { color: c.text },
    variant === 'danger' && { color: '#fff' },
    size === 'sm' && { fontSize: 14 },
    size === 'md' && { fontSize: 15 },
    size === 'lg' && { fontSize: 17 },
    textStyle,
  ];

  return (
    <TouchableOpacity style={btnStyle} onPress={onPress} disabled={disabled || loading} activeOpacity={0.75}>
      {loading ? <ActivityIndicator color={variant === 'primary' || variant === 'danger' ? '#fff' : c.primary} /> : <Text style={txtStyle}>{title}</Text>}
    </TouchableOpacity>
  );
}
