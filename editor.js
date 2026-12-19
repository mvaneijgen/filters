import {basicSetup} from 'codemirror'
import {EditorState, Compartment} from '@codemirror/state'
import {EditorView, keymap} from '@codemirror/view'
import {undo, redo, undoDepth, redoDepth, indentWithTab, isolateHistory} from '@codemirror/commands'
import {xml} from '@codemirror/lang-xml'
import {html} from '@codemirror/lang-html'
import {css} from '@codemirror/lang-css'
import {oneDark} from '@codemirror/theme-one-dark'

const languages = {css: css(), html: html(), svg: xml(), tile: xml()}
export function parse(file, text) {
  return languages[file].language.parser.parse(text)
}

export function editor(parent, onEdit) {
  const theme = new Compartment()
  const colors = () => document.documentElement.dataset.theme === 'dark' ? oneDark : []
  const states = new Map()
  let key
  const view = new EditorView({parent})
  function open(id, file, value) {
    if (key) states.set(key, view.state)
    key = id
    const saved = states.get(key)
    view.setState(saved?.doc.toString() === value ? saved : EditorState.create({
      doc: value,
      extensions: [
        basicSetup, keymap.of([indentWithTab]), languages[file], EditorView.lineWrapping,
        theme.of(colors()), EditorView.contentAttributes.of({'aria-label':file.toUpperCase() + ' source'}),
        EditorView.updateListener.of(update => {
          if (update.docChanged) onEdit(update.state.doc.toString())
        })
      ]
    }))
    recolor()
  }
  function recolor() {
    view.dispatch({effects: theme.reconfigure(colors())})
  }
  function insert(at, text) {
    view.dispatch({changes: {from: at, insert: text}, selection: {anchor: at, head: at + text.length}, scrollIntoView:true})
    if (parent.offsetWidth) view.focus()
  }
  function cssError(source) {
    const tree = languages.css.language.parser.parse(source)
    let line
    tree.iterate({enter(node) {
      if (!line && node.type.isError) line = source.slice(0, node.from).split('\n').length
    }})
    return line
  }
  return {
    open, insert, recolor, cssError,
    patch(from, to, insert) {
      view.dispatch({changes: {from, to, insert}, annotations: isolateHistory.of('full')})
    },
    refresh() { view.requestMeasure() },
    undo: () => undo(view), redo: () => redo(view),
    canUndo: () => undoDepth(view.state) > 0,
    canRedo: () => redoDepth(view.state) > 0
  }
}
