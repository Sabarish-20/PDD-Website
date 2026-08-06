export const useColorScheme = () => 'light';
export const Svg = 'svg';
export const Path = 'path';
export const Circle = 'circle';
export const Rect = 'rect';
export const G = 'g';
export const Line = 'line';
export const Polyline = 'polyline';
export const Polygon = 'polygon';

export const Platform = {
  OS: 'web',
  select: (objs) => objs.web || objs.default,
};

export const Dimensions = {
  get: () => ({ width: 1024, height: 768 }),
  addEventListener: () => ({ remove: () => {} }),
};

export const Alert = {
  alert: (title, message) => window.alert(`${title}\n${message}`),
};

export const Share = {
  share: async (content) => {
    if (navigator.share) {
      await navigator.share(content);
    } else if (content.url || content.message) {
      window.prompt('Copy link:', content.url || content.message);
    }
  },
};

export const Linking = {
  openURL: async (url) => window.open(url, '_blank'),
  canOpenURL: async () => true,
};

export const Animated = {
  Value: function (val) {
    this.value = val;
    this.setValue = (v) => { this.value = v; };
    this.interpolate = () => val;
  },
  timing: () => ({ start: (cb) => cb && cb() }),
  loop: () => ({ start: () => {} }),
  sequence: () => ({ start: () => {} }),
  View: 'div',
};

export const TurboModuleRegistry = {
  get: () => null,
  getEnforcing: () => ({}),
};

export const StyleSheet = {
  create: (styles) => styles,
};

export const View = 'div';
export const Text = 'span';
export const TextInput = 'input';
export const TouchableOpacity = 'button';
export const Pressable = 'button';
export const Switch = 'input';
export const Image = 'img';
export const ScrollView = 'div';
export const ActivityIndicator = 'div';
export const KeyboardAvoidingView = 'div';
export const SafeAreaView = 'div';
export const StatusBar = 'div';
export const Modal = 'div';
export const FlatList = 'div';

export const Audio = {
  Sound: {
    createAsync: async () => ({ sound: { playAsync: async () => {}, stopAsync: async () => {}, unloadAsync: async () => {} } }),
  },
};

export const requestMediaLibraryPermissionsAsync = async () => ({ status: 'granted' });
export const launchImageLibraryAsync = async () => ({ canceled: true, assets: [] });
export const MediaTypeOptions = { Images: 'Images', Videos: 'Videos', All: 'All' };
export const getDocumentAsync = async () => ({ canceled: true, assets: [] });

export default {
  useColorScheme,
  Platform,
  Dimensions,
  Alert,
  Share,
  Linking,
  Animated,
  Svg,
  Path,
  Circle,
  Rect,
  G,
  Line,
  Polyline,
  Polygon,
  TurboModuleRegistry,
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Pressable,
  Switch,
  Image,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  SafeAreaView,
  StatusBar,
  Modal,
  FlatList,
  Audio,
  requestMediaLibraryPermissionsAsync,
  launchImageLibraryAsync,
  MediaTypeOptions,
  getDocumentAsync,
};
