import { ErrorMessageDialog } from "../dialogs/error-message-dialog";

/**
 OcrLanguages enum.
*/
let WebOcrLanguagesEnumJS: any = Vintasoft.Shared.EnumGenerator.create([
  { name: "None", value: 0 },
  { name: "English", value: 1 }
], true);

/**
 OcrRecognitionMode enum.
*/
let WebOcrRecognitionModeEnumJS: any = Vintasoft.Shared.EnumGenerator.create([
  { name: "Quality", value: 0 },
  { name: "Speed", value: 1 }
], false);

/**
 OcrRecognitionRegionType enum.
*/
let WebOcrRecognitionRegionTypeEnumJS: any = Vintasoft.Shared.EnumGenerator.create([
  { name: "SegmentedPage", value: 0 },
  { name: "SingleColumn", value: 1 },
  { name: "SingleBlockOfVertText", value: 2 },
  { name: "SingleBlock", value: 3 },
  { name: "SingleLine", value: 4 },
  { name: "SingleWord", value: 5 },
  { name: "CircleWord", value: 6 },
  { name: "SingleChar", value: 7 },
  { name: "SegmentedAndOrientedPage", value: 8 },
  { name: "SparseText", value: 9 },
  { name: "OrientedSparseText", value: 10 }
], false);

/**
 OcrImageBinarization enum.
*/
let WebOcrImageBinarizationEnumJS: any = Vintasoft.Shared.EnumGenerator.create([
  { name: "None", value: 0 },
  { name: "Global", value: 1 },
  { name: "Adaptive", value: 2 }
], false);

/**
 OcrResultFileFormat enum.
*/
let WebOcrResultFileFormatEnumJS: any = Vintasoft.Shared.EnumGenerator.create([
  { name: "Text", value: 0 },
  { name: "FormattedText", value: 1 },
  { name: "PDF", value: 2 }
], false);

let _ocrSettings: WebOcrSettingsJS;

/**
 * A helper that helps to create UI for image annotating.
 */
export class WebOcrSettingsJS {

  _languages: any | null = null;
  _recognitionMode: any | null = null;
  _recognitionRegionType: any | null = null;
  _imageBinarizationMode: any | null = null;
  _resultFileFormat: any | null = null;
  _resultFileName: string = '';

  constructor() {
    _ocrSettings = this;

    this._languages = new WebOcrLanguagesEnumJS(0);
    var allLanguages = this._languages.getAllAvailableNames();
    if (allLanguages.includes("English")) {
      this._languages = new WebOcrLanguagesEnumJS("English");
    }

    this._recognitionMode = new WebOcrRecognitionModeEnumJS(0);
    this._recognitionRegionType = new WebOcrRecognitionRegionTypeEnumJS(8);
    this._imageBinarizationMode = new WebOcrImageBinarizationEnumJS(2);
    this._resultFileFormat = new WebOcrResultFileFormatEnumJS(0);
    this._resultFileName = "ocrResultFile";
  }



  /**
   Gets the languages, which are suported by Tesseract OCR.
   @returns {WebOcrLanguagesEnumJS} The languages, which are suported by Tesseract OCR.
   @property @public
  */
  get_Languages = function() {
    return _ocrSettings._languages;
  }
  /**
   Sets the languages, which are suported by Tesseract OCR.
   @param {WebOcrLanguagesEnumJS} value The languages, which are suported by Tesseract OCR.
   @property @public
  */
  set_Languages = function (value: any) {
    var enumItem = new WebOcrLanguagesEnumJS(value);
    _ocrSettings._languages = enumItem;
  }

  /**
   Gets the OCR recognition mode.
   @returns {WebOcrRecognitionModeEnumJS} The OCR recognition mode.
   @property @public
  */
  get_RecognitionMode = function () {
    return _ocrSettings._recognitionMode;
  }
  /**
   Sets the OCR recognition mode.
   @param {WebOcrRecognitionModeEnumJS} value The OCR recognition mode.
   @property @public
  */
  set_RecognitionMode = function (value: any) {
    _ocrSettings._recognitionMode = new WebOcrRecognitionModeEnumJS(value);
  }

  /**
   Gets the OCR recognition region type.
   @returns {WebOcrRecognitionRegionTypeEnumJS} The OCR recognition region type.
   @property @public
  */
  get_RecognitionRegionType = function () {
    return _ocrSettings._recognitionRegionType;
  }
  /**
   Sets the OCR recognition region type.
   @param {WebOcrRecognitionRegionTypeEnumJS} value The OCR recognition region type.
   @property @public
  */
  set_RecognitionRegionType = function (value: any) {
    _ocrSettings._recognitionRegionType = new WebOcrRecognitionRegionTypeEnumJS(value);
  }

  /**
   Gets the image binarization mode.
   @returns {WebOcrImageBinarizationEnumJS} The image binarization mode.
   @property @public
  */
  get_ImageBinarizationMode = function () {
    return _ocrSettings._imageBinarizationMode;
  }
  /**
   Sets the image binarization mode.
   @param {WebOcrImageBinarizationEnumJS} value The image binarization mode.
   @property @public
  */
  set_ImageBinarizationMode = function (value: any) {
    _ocrSettings._imageBinarizationMode = new WebOcrImageBinarizationEnumJS(value);
  }

  /**
   Gets the format of result file.
   @returns {WebOcrResultFileFormatEnumJS} The format of result file.
   @property @public
  */
  get_ResultFileFormat = function () {
    return _ocrSettings._resultFileFormat;
  }
  /**
   Sets the format of result file.
   @param {WebOcrResultFileFormatEnumJS} value The format of result file.
   @property @public
  */
  set_ResultFileFormat = function (value: any) {
    _ocrSettings._resultFileFormat = new WebOcrResultFileFormatEnumJS(value);
  }

  /**
   Gets a name of result file.
   @returns {string} A name of result file.
   @property @public
  */
  get_ResultFileName = function () {
    return _ocrSettings._resultFileName;
  }
  /**
   Sets a name of result file.
   @param {string} value A name of result file.
   @property @public
  */
  set_ResultFileName = function (value: any) {
    _ocrSettings._resultFileName = value;
  }



  static initOcrLanguages(ocrService: Vintasoft.Shared.WebServiceControllerJS | null, resultFunc: Function) {
    function __getOcrLanguages() {
      // create parameters for web request
      var requestParams = {
        type: 'POST'
      }
      // create the web request for text recognition
      var request = new Vintasoft.Shared.WebRequestJS("GetSupportedLanguages", __initOcrLanguages, __errorOcrLanguages, requestParams);
      // send the request to the OCR web service
      ocrService?.sendRequest(request);
    }

    function __initOcrLanguages(data: any) {
      __createOcrLanguagesEnum(data.languages);
    }

    function __errorOcrLanguages(data: any) {
      new ErrorMessageDialog(data.errorMessage);

      __createOcrLanguagesEnum(["English"]);
    }

    function __createOcrLanguagesEnum(languages: string[]) {
      let enumElements = [];
      enumElements.push({ name: "None", value: 0 });

      for (var i = 0; i < languages.length; i++) {
        let name = languages[i];
        let value = Math.pow(2, i);

        enumElements.push({ name: name, value: value });
      }

      WebOcrLanguagesEnumJS = Vintasoft.Shared.EnumGenerator.create(enumElements, true);

      if (resultFunc) {
        resultFunc();
      }
    }


    __getOcrLanguages();
  }

}
